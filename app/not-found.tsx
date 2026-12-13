import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { T } from '@/lib/i18n';

export default function NotFound() {
  return (
    <div className="container-wrapper flex flex-1 flex-col items-center justify-center gap-4 py-24 text-center">
      <h1 className="text-3xl font-semibold tracking-tight">
        <T en="Page not found" de="Seite nicht gefunden" />
      </h1>
      <p className="text-muted-foreground">
        <T en="This page does not exist or has moved." de="Diese Seite gibt es nicht oder sie ist umgezogen." />
      </p>
      <Button asChild size="sm">
        <Link href="/">
          <T en="Back to the start page" de="Zur Startseite" />
        </Link>
      </Button>
    </div>
  );
}
