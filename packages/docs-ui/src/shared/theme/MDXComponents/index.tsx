import React, {type ComponentProps, type SVGProps} from 'react';
import Head from '@docusaurus/Head';
import MDXCode from '@theme/MDXComponents/Code';
import ChannelCode from '../../components/ChannelCode';
import MDXAnchor from './MDXAnchor';
import MDXPre from '@theme/MDXComponents/Pre';
import MDXDetails from '@theme/MDXComponents/Details';
import MDXHeading from '@theme/MDXComponents/Heading';
import MDXUl from '@theme/MDXComponents/Ul';
import MDXLi from '@theme/MDXComponents/Li';
import MDXImg from '@theme/MDXComponents/Img';
import Admonition from '@theme/Admonition';
import Mermaid from '@theme/Mermaid';
import FeatureCardGrid, {FeatureCard} from '../../components/FeatureCardGrid';
import FeatureNote from '../../components/FeatureNote';
import ImageCarousel from '../../components/ImageCarousel';
import NextChannel from '../../components/NextChannel';
import UI from '../../components/UI';
import CloudRegions from '../../components/CloudRegions';
import CloudFeatures from '../../components/CloudFeatures';
import RegionIps from '../../components/RegionIps';

import type {MDXComponentsObject} from '@theme/MDXComponents';

function LniInfo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="1em"
      height="1em"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}>
      <circle cx={12} cy={12} r={10} />
      <line x1={12} y1={16} x2={12} y2={12} />
      <line x1={12} y1={8} x2={12.01} y2={8} />
    </svg>
  );
}

function MDXTable(props: ComponentProps<'table'>) {
  const {children, ...rest} = props;
  // Wrap bare <tr> children in <tbody> to fix DOM nesting warnings
  const wrapped = React.Children.map(children, child => {
    if (React.isValidElement(child) && child.type === 'tr') {
      return <tbody>{child}</tbody>;
    }
    return child;
  });
  // The horizontal-scroll wrapper (.zd-table-scroll) is added at build time by the
  // rehypeWrapTables plugin so raw-HTML tables get it too — don't double-wrap here.
  return <table {...rest}>{wrapped}</table>;
}

const MDXComponents = {
  Head,
  table: MDXTable,
  details: MDXDetails,
  Details: MDXDetails,
  code: Object.assign((props: {children?: React.ReactNode}) => (
    <ChannelCode inner={MDXCode} {...props} />
  )),
  // MDXAnchor wraps the theme `<a>` so bare <a id> aliases register as anchors
  // for Docusaurus's build-time broken-anchor report (see MDXAnchor.tsx).
  a: MDXAnchor,
  // MDX compiles a lower-case JSX name to the literal element and never consults
  // this map, so an authored `<a id="...">` alias cannot reach MDXAnchor above.
  // The remarkRegisterBareAnchors policy renames those elements to `AnchorAlias`,
  // which resolves here. Both keys stay: lower-case `<a href>` links arrive as `a`.
  AnchorAlias: MDXAnchor,
  pre: Object.assign(MDXPre, {mdxTag: 'pre'}),
  ul: MDXUl,
  li: MDXLi,
  img: MDXImg,
  h1: Object.assign((props: any) => <MDXHeading as="h1" {...props} />, {mdxTag: 'h1'}),
  h2: Object.assign((props: any) => <MDXHeading as="h2" {...props} />, {mdxTag: 'h2'}),
  h3: Object.assign((props: any) => <MDXHeading as="h3" {...props} />, {mdxTag: 'h3'}),
  h4: Object.assign((props: any) => <MDXHeading as="h4" {...props} />, {mdxTag: 'h4'}),
  h5: Object.assign((props: any) => <MDXHeading as="h5" {...props} />, {mdxTag: 'h5'}),
  h6: Object.assign((props: any) => <MDXHeading as="h6" {...props} />, {mdxTag: 'h6'}),
  admonition: Admonition,
  mermaid: Mermaid,
  FeatureCardGrid,
  FeatureCard,
  FeatureNote,
  ImageCarousel,
  // Live Zilliz Cloud region/feature/IP tables backed by the cloud-data CMS.
  CloudRegions,
  CloudFeatures,
  RegionIps,
  // Release Channel block gate used by generated guides markdown
  NextChannel,
  // Inline console/UI label marker used across EN and ZH guides
  UI,
  // Custom icons used in docs
  LniInfo,
};

export default MDXComponents as unknown as MDXComponentsObject;
