import {
  Building2,
  FlaskConical,
  Handshake,
  Landmark,
  type LucideIcon,
  Megaphone,
  PencilLine,
  Presentation,
  ShoppingCart,
  Sparkles,
} from 'lucide-react';
import type { ChartConfig } from '@/components/ui/chart';
import type { Translated } from '@/lib/languages';

/** Two series over six positions: the names of the two series, then `[position, first, second]` rows. */
type Pair = [string, string, [string, number, number][]];

/** Sample data of one field of work, shaped for the eight charts of the start page. All values are made up. */
type Topic = {
  name: Translated;
  icon: LucideIcon;
  area: Pair;
  bar: Pair;
  line: Pair;
  /** Five parts of a whole. */
  pie: [string, number][];
  /** Two things rated on six dimensions: their names, then `[dimension, first, second]`. */
  radar: Pair;
  /** Three goals with their progress in percent. */
  radial: [string, number][];
  /** A measure as bars and a second one as a line, over four periods. */
  composed: Pair;
  /** The names of the two numbers, then ten `[x, y]` points. */
  scatter: [string, string, [number, number][]];
};

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const quarters = ['Q1', 'Q2', 'Q3', 'Q4'];
const over = (labels: string[], first: number[], second: number[]) =>
  labels.map((label, index): [string, number, number] => [label, first[index], second[index]]);

const topics: Topic[] = [
  {
    name: { en: 'Finance', de: 'Finanzen' },
    icon: Landmark,
    area: ['Revenue', 'Costs', over(months, [420, 480, 450, 530, 580, 630], [310, 330, 340, 360, 370, 390])],
    bar: ['Income', 'Expenses', over(months, [84, 91, 78, 102, 96, 110], [61, 70, 66, 73, 80, 77])],
    line: ['Portfolio', 'Benchmark', over(months, [100, 104, 101, 109, 113, 118], [100, 102, 103, 105, 107, 109])],
    pie: [['Stocks', 46], ['Bonds', 24], ['Real estate', 14], ['Cash', 10], ['Gold', 6]],
    radar: ['Fund A', 'Fund B', over(['Return', 'Risk', 'Fees', 'Liquidity', 'Yield', 'Growth'], [82, 55, 70, 90, 48, 76], [64, 78, 88, 70, 72, 58])],
    radial: [['Savings', 72], ['Budget', 88], ['Debt paid', 54]],
    composed: ['Revenue', 'Profit', over(quarters, [42000, 51000, 47000, 63000], [9000, 14000, 11000, 21000])],
    scatter: ['Risk (%)', 'Return (%)', [[4, 3], [6, 4], [7, 6], [9, 5], [10, 8], [12, 7], [13, 10], [15, 9], [17, 12], [19, 13]]],
  },
  {
    name: { en: 'Science', de: 'Wissenschaft' },
    icon: FlaskConical,
    area: ['Treated', 'Control', over(['0 h', '2 h', '4 h', '6 h', '8 h', '10 h'], [12, 28, 51, 74, 88, 93], [11, 16, 22, 27, 31, 34])],
    bar: ['Yield', 'Purity', over(['A', 'B', 'C', 'D', 'E', 'F'], [42, 58, 51, 67, 73, 61], [88, 91, 79, 94, 90, 85])],
    line: ['Measured', 'Model', over(['10°', '20°', '30°', '40°', '50°', '60°'], [14, 19, 27, 38, 52, 71], [13, 20, 28, 39, 54, 70])],
    pie: [['Nitrogen', 78], ['Oxygen', 21], ['Argon', 9], ['CO2', 4], ['Other', 2]],
    radar: ['Method A', 'Method B', over(['Accuracy', 'Speed', 'Cost', 'Recall', 'Stability', 'Reach'], [91, 62, 55, 84, 77, 68], [78, 88, 80, 71, 65, 82])],
    radial: [['Samples', 81], ['Analysis', 62], ['Review', 35]],
    composed: ['Samples', 'Positive', over(['Week 1', 'Week 2', 'Week 3', 'Week 4'], [320, 410, 380, 460], [41, 66, 52, 83])],
    scatter: ['Dose (mg)', 'Response', [[1, 12], [2, 19], [3, 24], [4, 31], [5, 33], [6, 38], [7, 45], [8, 52], [9, 55], [10, 63]]],
  },
  {
    name: { en: 'AI', de: 'KI' },
    icon: Sparkles,
    area: ['Input tokens', 'Output tokens', over(months, [120, 180, 260, 340, 470, 610], [40, 65, 90, 130, 180, 240])],
    bar: ['Model A', 'Model B', over(['Code', 'Math', 'Vision', 'Speech', 'Search', 'Agents'], [86, 74, 81, 69, 77, 72], [79, 88, 70, 83, 68, 80])],
    line: ['Training loss', 'Validation loss', over(['1', '2', '3', '4', '5', '6'], [92, 61, 44, 33, 27, 23], [95, 68, 52, 44, 41, 40])],
    pie: [['Chat', 41], ['Coding', 27], ['Search', 15], ['Images', 11], ['Voice', 6]],
    radar: ['Small', 'Large', over(['Quality', 'Speed', 'Cost', 'Context', 'Tools', 'Safety'], [62, 94, 90, 55, 70, 81], [93, 58, 42, 90, 88, 85])],
    radial: [['Eval pass', 87], ['Cache hits', 64], ['GPU use', 78]],
    composed: ['Requests', 'Latency (ms)', over(quarters, [18000, 26000, 39000, 54000], [820, 640, 510, 430])],
    scatter: ['Parameters (B)', 'Score', [[1, 41], [3, 52], [7, 58], [8, 63], [13, 66], [20, 71], [34, 74], [70, 79], [120, 83], [180, 86]]],
  },
  {
    name: { en: 'Marketing', de: 'Marketing' },
    icon: Megaphone,
    area: ['Organic', 'Paid', over(months, [310, 340, 390, 420, 480, 520], [120, 180, 150, 220, 260, 240])],
    bar: ['Clicks', 'Sign-ups', over(['Search', 'Social', 'Email', 'Video', 'Display', 'Referral'], [94, 71, 58, 46, 33, 52], [31, 18, 27, 12, 6, 22])],
    line: ['Open rate', 'Click rate', over(months, [38, 41, 39, 44, 47, 46], [6, 7, 6, 9, 11, 10])],
    pie: [['Search', 38], ['Social', 26], ['Email', 17], ['Direct', 12], ['Referral', 7]],
    radar: ['Campaign A', 'Campaign B', over(['Reach', 'Clicks', 'Leads', 'Cost', 'Recall', 'Shares'], [88, 64, 52, 70, 76, 45], [61, 82, 77, 58, 54, 80])],
    radial: [['Leads', 76], ['Budget used', 58], ['Brand lift', 41]],
    composed: ['Spend', 'Leads', over(quarters, [24000, 31000, 28000, 37000], [410, 620, 540, 810])],
    scatter: ['Spend (k)', 'Leads', [[2, 31], [4, 52], [5, 60], [7, 88], [9, 96], [11, 121], [12, 118], [15, 149], [18, 171], [21, 186]]],
  },
  {
    name: { en: 'Webshop', de: 'Webshop' },
    icon: ShoppingCart,
    area: ['Visitors', 'Buyers', over(months, [820, 910, 880, 1040, 1180, 1320], [61, 74, 69, 88, 104, 121])],
    bar: ['Orders', 'Returns', over(['Shoes', 'Shirts', 'Bags', 'Hats', 'Socks', 'Belts'], [182, 240, 96, 71, 154, 48], [31, 22, 9, 5, 8, 3])],
    line: ['Cart value', 'Shipping', over(months, [58, 61, 60, 66, 71, 74], [6, 6, 7, 7, 6, 5])],
    pie: [['Card', 44], ['PayPal', 29], ['Invoice', 14], ['Wallet', 9], ['Other', 4]],
    radar: ['Desktop', 'Mobile', over(['Visits', 'Carts', 'Orders', 'Reviews', 'Returns', 'Repeat'], [64, 72, 81, 58, 40, 66], [92, 68, 59, 71, 47, 52])],
    radial: [['Checkout', 68], ['In stock', 91], ['On time', 83]],
    composed: ['Orders', 'Basket (€)', over(quarters, [3200, 4100, 3800, 6400], [54, 58, 61, 72])],
    scatter: ['Price (€)', 'Units sold', [[9, 410], [14, 360], [19, 330], [24, 270], [29, 240], [39, 180], [49, 150], [59, 110], [79, 70], [99, 45]]],
  },
  {
    name: { en: 'Sales', de: 'Vertrieb' },
    icon: Handshake,
    area: ['Pipeline', 'Closed', over(months, [540, 610, 580, 690, 740, 820], [180, 210, 190, 260, 300, 340])],
    bar: ['Target', 'Actual', over(['North', 'South', 'East', 'West', 'Central', 'Export'], [80, 70, 90, 60, 75, 50], [86, 62, 97, 71, 68, 58])],
    line: ['Win rate', 'Churn', over(months, [24, 26, 25, 29, 31, 33], [6, 5, 6, 4, 4, 3])],
    pie: [['New', 36], ['Renewal', 31], ['Upsell', 18], ['Partner', 10], ['Other', 5]],
    radar: ['Team A', 'Team B', over(['Calls', 'Demos', 'Deals', 'Size', 'Speed', 'Renewals'], [84, 66, 71, 58, 77, 80], [61, 85, 64, 82, 55, 69])],
    radial: [['Quota', 84], ['Forecast', 67], ['Renewals', 92]],
    composed: ['Deals', 'Avg. size (k)', over(quarters, [140, 180, 165, 230], [18, 21, 20, 26])],
    scatter: ['Calls', 'Deals', [[20, 2], [35, 3], [40, 5], [55, 6], [60, 8], [75, 9], [80, 12], [95, 13], [110, 15], [130, 19]]],
  },
  {
    name: { en: 'Enterprise', de: 'Unternehmen' },
    icon: Building2,
    area: ['Headcount', 'Open roles', over(months, [1180, 1210, 1240, 1290, 1330, 1380], [64, 71, 58, 80, 77, 69])],
    bar: ['Budget', 'Spent', over(['IT', 'HR', 'Sales', 'R&D', 'Ops', 'Legal'], [120, 60, 140, 180, 110, 40], [104, 55, 151, 162, 98, 31])],
    line: ['Tickets', 'Resolved', over(months, [310, 280, 340, 300, 260, 240], [290, 275, 310, 305, 270, 250])],
    pie: [['Europe', 39], ['Americas', 31], ['Asia', 20], ['Africa', 6], ['Oceania', 4]],
    radar: ['This year', 'Last year', over(['Growth', 'Margin', 'Quality', 'Safety', 'People', 'Climate'], [78, 66, 85, 91, 72, 60], [64, 70, 80, 86, 68, 44])],
    radial: [['OKRs', 71], ['Audit', 95], ['Training', 58]],
    composed: ['Revenue', 'Staff', over(quarters, [210000, 236000, 228000, 271000], [1180, 1240, 1290, 1380])],
    scatter: ['Tenure (years)', 'Satisfaction', [[1, 62], [2, 66], [3, 64], [4, 71], [5, 70], [7, 76], [9, 74], [11, 80], [14, 79], [18, 85]]],
  },
  {
    name: { en: 'Consulting', de: 'Beratung' },
    icon: Presentation,
    area: ['Billable', 'Internal', over(months, [1420, 1510, 1380, 1620, 1700, 1640], [310, 280, 360, 250, 240, 290])],
    bar: ['Planned', 'Delivered', over(['Audit', 'Strategy', 'Data', 'Cloud', 'Change', 'Risk'], [40, 55, 70, 62, 35, 28], [38, 61, 66, 70, 30, 31])],
    line: ['Utilisation', 'Target', over(months, [71, 74, 69, 78, 81, 79], [75, 75, 75, 75, 75, 75])],
    pie: [['Strategy', 34], ['Data', 26], ['Cloud', 21], ['Change', 12], ['Risk', 7]],
    radar: ['Client A', 'Client B', over(['Scope', 'Budget', 'Pace', 'Trust', 'Impact', 'Reuse'], [80, 62, 74, 90, 85, 48], [66, 84, 58, 72, 69, 77])],
    radial: [['Utilisation', 79], ['On budget', 86], ['Referrals', 47]],
    composed: ['Projects', 'Day rate (€)', over(quarters, [18, 24, 21, 29], [1150, 1200, 1220, 1300])],
    scatter: ['Team size', 'Weeks', [[2, 6], [3, 8], [3, 10], [4, 11], [5, 14], [6, 13], [7, 18], [8, 20], [10, 24], [12, 30]]],
  },
];

const tokens = [1, 2, 3, 4, 5].map((index) => `var(--chart-${index})`);
const compact = new Intl.NumberFormat('en', { notation: 'compact' });
/** A name as a key that is safe in an object and in a CSS variable. */
const keyOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** A pair as props for a chart whose example draws the keys `first` and `second` over `index`. */
function pair([a, b, rows]: Pair, index: string, first: string, second: string) {
  return {
    data: rows.map(([position, x, y]) => ({ [index]: position, [first]: x, [second]: y })),
    config: { [first]: { label: a, color: tokens[0] }, [second]: { label: b, color: tokens[1] } } satisfies ChartConfig,
  };
}

/** Named values as props for a chart that draws one part per name (pie, radial). */
function named(parts: [string, number][], nameKey: string, valueKey: string) {
  return {
    data: parts.map(([name, value]) => ({ [nameKey]: keyOf(name), [valueKey]: value })),
    config: Object.fromEntries(
      parts.map(([name], index) => [keyOf(name), { label: name, color: tokens[index % tokens.length] }]),
    ) satisfies ChartConfig,
  };
}

export type HomeDataset = {
  name: Translated;
  icon: LucideIcon;
  /** Props that replace the sample of each start-page example, by chart; `undefined` shows the sample. */
  props?: Record<string, Record<string, unknown>>;
};

/** The data sets the start page steps through. The keys follow the examples in `components/examples/*-demo.tsx`. */
export const homeDatasets: HomeDataset[] = [
  ...topics.map((topic) => ({
    name: topic.name,
    icon: topic.icon,
    props: {
      area: pair(topic.area, 'month', 'desktop', 'mobile'),
      bar: pair(topic.bar, 'month', 'desktop', 'mobile'),
      line: pair(topic.line, 'month', 'desktop', 'mobile'),
      pie: named(topic.pie, 'browser', 'visitors'),
      radar: pair(topic.radar, 'skill', 'anna', 'ben'),
      radial: named(topic.radial, 'goal', 'progress'),
      composed: {
        ...pair(topic.composed, 'quarter', 'revenue', 'costs'),
        // the two measures have different units, so the line gets its own axis
        series: [
          { key: 'revenue', type: 'bar' },
          { key: 'costs', type: 'line', axis: 'right' },
        ],
        valueFormatter: (value: number) => compact.format(value),
        rightValueFormatter: (value: number) => compact.format(value),
      },
      scatter: {
        data: topic.scatter[2].map(([height, weight]) => ({ height, weight })),
        config: { height: { label: topic.scatter[0] }, weight: { label: topic.scatter[1], color: tokens[0] } },
      },
    },
  })),
  // the examples as they ship: what you get before you pass your own data
  { name: { en: 'Custom', de: 'Eigene' }, icon: PencilLine },
];
