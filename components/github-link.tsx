import { GitHubIcon } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { gitConfig, githubUrl } from '@/lib/shared';

/** Star count at build time; nothing when the repository is not public or GitHub is not reachable. */
async function getStars() {
  try {
    const response = await fetch(`https://api.github.com/repos/${gitConfig.user}/${gitConfig.repo}`, {
      cache: 'force-cache',
    });
    if (!response.ok) return null;
    const count = (await response.json()).stargazers_count;
    if (typeof count !== 'number') return null;
    return count >= 1000 ? `${(count / 1000).toFixed(1)}k` : String(count);
  } catch {
    return null;
  }
}

export async function GitHubLink() {
  const stars = await getStars();

  return (
    <Button asChild variant="ghost" size="sm" className="px-2">
      <a href={githubUrl} target="_blank" rel="noreferrer">
        <GitHubIcon className="size-4" />
        {stars ? (
          <span className="text-xs text-muted-foreground tabular-nums">{stars}</span>
        ) : (
          <span className="sr-only">GitHub</span>
        )}
      </a>
    </Button>
  );
}
