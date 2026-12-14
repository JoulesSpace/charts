import defaultMdxComponents from 'fumadocs-ui/mdx';
import { Step, Steps } from 'fumadocs-ui/components/steps';
import { Tab as BaseTab, Tabs as BaseTabs } from 'fumadocs-ui/components/tabs';
import type { MDXComponents } from 'mdx/types';
import type { ComponentProps } from 'react';
import { AgentPrompt } from '@/components/agent-prompt';
import { Example } from '@/components/example';
import { ChartCardStatesDemo } from '@/components/demos/chart-card-states-demo';
import { ChartToolbarOverflowDemo } from '@/components/demos/chart-toolbar-overflow-demo';
import { AutoChartDemo } from '@/components/demos/auto-chart-demo';
import { BackendDataDemo } from '@/components/demos/backend-data-demo';
import { DashboardDemo } from '@/components/demos/dashboard-demo';
import { ExplainDemo } from '@/components/demos/explain-demo';
import { ChartZoomDemo } from '@/components/demos/chart-zoom-demo';
import { ScrollytellingDemo } from '@/components/demos/scrollytelling-demo';
import { EdgeCasesDemo, LoadingDemo } from '@/components/demos/chart-states-demo';
import { Accepts, AvoidFor, DataTypesTable, ErrorCatalogue, UseFor, WhichChart } from '@/components/data-docs';
import { DataGridDemo } from '@/components/demos/data-grid-demo';
import { DataTableDemo } from '@/components/demos/data-table-demo';
import { LiveGridDemo } from '@/components/demos/live-grid-demo';
import { RechartsDemo } from '@/components/demos/recharts-demo';
import { ShadcnDemo } from '@/components/demos/shadcn-demo';
import { StylePresetsDemo } from '@/components/demos/style-presets-demo';
import { PaletteImporter } from '@/components/palette-importer';
import { ThemeColors } from '@/components/theme-colors';
import { LinkCard, LinkCards } from '@/components/link-card';
import { MdxTable } from '@/components/mdx-table';

/** Tabs without a frame around them, so content inside keeps the full width. */
function Tabs(props: ComponentProps<typeof BaseTabs>) {
  return (
    <BaseTabs
      {...props}
      className="rounded-none border-none bg-transparent [&>[role=tablist]]:border-b [&>[role=tablist]]:px-0"
    />
  );
}

function Tab(props: ComponentProps<typeof BaseTab>) {
  return <BaseTab {...props} className="rounded-none bg-transparent px-0 pb-0" />;
}

export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    table: MdxTable,
    Accepts,
    AgentPrompt,
    ChartCardStatesDemo,
    ChartToolbarOverflowDemo,
    AutoChartDemo,
    BackendDataDemo,
    DashboardDemo,
    ExplainDemo,
    ChartZoomDemo,
    ScrollytellingDemo,
    AvoidFor,
    DataTypesTable,
    ErrorCatalogue,
    Example,
    DataGridDemo,
    DataTableDemo,
    EdgeCasesDemo,
    LoadingDemo,
    LiveGridDemo,
    RechartsDemo,
    ShadcnDemo,
    StylePresetsDemo,
    LinkCard,
    LinkCards,
    Step,
    Steps,
    Tab,
    Tabs,
    PaletteImporter,
    ThemeColors,
    UseFor,
    WhichChart,
    ...components,
  } satisfies MDXComponents;
}

export const useMDXComponents = getMDXComponents;

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>;
}
