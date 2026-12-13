import { createMDX } from 'fumadocs-mdx/next';

const withMDX = createMDX();

// Set by the GitHub Pages workflow (for example "/charts"). Empty locally.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

/** @type {import('next').NextConfig} */
const config = {
  output: 'export',
  reactStrictMode: true,
  devIndicators: false,
  // do not let `next dev` write an AGENTS.md into the repository
  agentRules: false,
  experimental: { agentUpgrade: false },
  basePath,
  images: { unoptimized: true },
};

export default withMDX(config);
