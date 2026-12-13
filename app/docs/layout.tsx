import { DocsSidebar } from '@/components/docs-sidebar';
import { getDocsNav } from '@/lib/nav';

export default function Layout({ children }: LayoutProps<'/docs'>) {
  return (
    <div className="container-wrapper flex flex-1 items-start">
      <DocsSidebar groups={getDocsNav()} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
