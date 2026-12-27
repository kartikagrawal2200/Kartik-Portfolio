const USERNAME = 'kartikagrawal2200';
const PUBLIC_RECENT = ['SpendLeaf', 'Samajh', 'Hubverse'];

function formatDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

function computeContributionStats(calendar) {
  const days = calendar.weeks
    .flatMap(w => w.contributionDays)
    .sort((a, b) => a.date.localeCompare(b.date));

  const total = calendar.totalContributions ?? days.reduce((s, d) => s + d.contributionCount, 0);
  const active = days.filter(d => d.contributionCount > 0);
  const activeDays = active.length;
  const avgPerDay = activeDays > 0 ? Number((total / activeDays).toFixed(2)) : 0;

  // Best day
  let best = null;
  for (const d of active) {
    if (!best || d.contributionCount > best.contributionCount) best = d;
  }
  const bestDay = best ? `${best.contributionCount} on ${formatDate(best.date)}` : '—';

  // Longest streak
  let longest = 0;
  let longestStart = null;
  let longestEnd = null;
  let run = 0;
  let runStart = null;
  for (const d of days) {
    if (d.contributionCount > 0) {
      if (run === 0) runStart = d.date;
      run += 1;
      if (run > longest) {
        longest = run;
        longestStart = runStart;
        longestEnd = d.date;
      }
    } else {
      run = 0;
      runStart = null;
    }
  }
  const longestRange = longestStart && longestEnd
    ? (longestStart === longestEnd ? formatDate(longestStart) : `${formatDate(longestStart)} to ${formatDate(longestEnd)}`)
    : '—';

  // Current streak (count backwards from latest day; allow today = 0 if yesterday was active)
  let current = 0;
  let i = days.length - 1;
  if (i >= 0 && days[i].contributionCount === 0) i -= 1;
  while (i >= 0 && days[i].contributionCount > 0) {
    current += 1;
    i -= 1;
  }

  const since = active.length > 0 ? formatDate(active[0].date) : (days.length > 0 ? formatDate(days[0].date) : '—');

  return {
    total,
    since,
    currentStreak: current,
    longestStreak: longest,
    longestRange,
    activeDays,
    avgPerDay,
    bestDay
  };
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    console.error('[api/github] Missing process.env.GITHUB_TOKEN');
    return res.status(500).json({ error: 'GitHub stats are not configured on the server.' });
  }

  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'kartik-portfolio'
  };

  try {
    const [userRes, reposRes, gqlRes] = await Promise.all([
      fetch(`https://api.github.com/users/${USERNAME}`, { headers }),
      fetch(`https://api.github.com/users/${USERNAME}/repos?sort=updated&per_page=100`, { headers }),
      fetch('https://api.github.com/graphql', {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `query($login: String!) {
            user(login: $login) {
              contributionsCollection {
                contributionCalendar {
                  totalContributions
                  weeks {
                    contributionDays {
                      date
                      contributionCount
                    }
                  }
                }
              }
            }
          }`,
          variables: { login: USERNAME }
        })
      })
    ]);

    if (!userRes.ok) {
      const body = await userRes.text();
      console.error('[api/github] users API failed:', userRes.status, body);
      return res.status(502).json({ error: `Failed to fetch GitHub profile (HTTP ${userRes.status}).` });
    }
    if (!reposRes.ok) {
      const body = await reposRes.text();
      console.error('[api/github] repos API failed:', reposRes.status, body);
      return res.status(502).json({ error: `Failed to fetch GitHub repositories (HTTP ${reposRes.status}).` });
    }
    if (!gqlRes.ok) {
      const body = await gqlRes.text();
      console.error('[api/github] GraphQL API failed:', gqlRes.status, body);
      return res.status(502).json({ error: `Failed to fetch GitHub contributions (HTTP ${gqlRes.status}).` });
    }

    const [user, repos, gql] = await Promise.all([
      userRes.json(),
      reposRes.json(),
      gqlRes.json()
    ]);

    if (gql.errors?.length || !gql.data?.user?.contributionsCollection?.contributionCalendar) {
      console.error('[api/github] GraphQL payload error:', JSON.stringify(gql.errors || gql));
      return res.status(502).json({ error: 'Failed to read GitHub contribution calendar.' });
    }

    const stars = Array.isArray(repos)
      ? repos.filter(r => !r.fork).reduce((sum, r) => sum + (r.stargazers_count || 0), 0)
      : 0;
    const stats = computeContributionStats(gql.data.user.contributionsCollection.contributionCalendar);

    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate');
    return res.status(200).json({
      username: USERNAME,
      repos: user.public_repos,
      followers: user.followers,
      stars,
      contributions: stats.total,
      since: stats.since,
      currentStreak: stats.currentStreak,
      longestStreak: stats.longestStreak,
      longestRange: stats.longestRange,
      activeDays: stats.activeDays,
      avgPerDay: stats.avgPerDay,
      bestDay: stats.bestDay,
      recent: PUBLIC_RECENT
    });
  } catch (err) {
    console.error('[api/github] Unexpected error:', err);
    return res.status(500).json({ error: 'Unable to load GitHub stats right now.' });
  }
}
