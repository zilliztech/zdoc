---
title: "November 2026 Release Notes | Cloud"
slug: /release-notes-2611
sidebar_label: "Nov, 2026"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "(placeholder) | Cloud"
type: origin
token: GktvwIJTdi6nOVkjyVGcPoHuneh
sidebar_position: 2
displayed_sidebar: releasesSidebar

---

import Admonition from '@theme/Admonition';


import Grid from '@site/src/components/Grid';

# November 2026 Release Notes

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **2026-11-30**

    </div>

    <div>

        ## Lake-search GA\{#lake-search-ga}

        Lake-search is now generally available in supported Zilliz-managed Cloud regions for projects on the Enterprise plan or higher. First previewed as part of Vector Lakebase, Lake-search lets you search data directly in your object storage using on-demand compute.

        - **External collections.** Build indexes and search Parquet, Lance, and Iceberg datasets in place. Refresh an external collection to reflect changes in the source data. For details, refer to [Create an External Collection](/docs/create-external-collection).

        - **Lake-search clusters.** Explore datasets with vector searches and queries. Clusters start automatically when requests arrive and scale to zero after a configurable idle period. For details, refer to the [Lake-search cluster guide](/docs/on-demand-cluster).

        To get started, see [Quickstart to External Data Lake Search](/docs/quick-start-to-external-data-lake-search) and [Quickstart to On-Demand Search](/docs/quick-start-to-on-demand-search).

        For supported regions, refer to [Cloud Providers & Regions](/docs/cloud-providers-and-regions).

    </div>

</Grid>
