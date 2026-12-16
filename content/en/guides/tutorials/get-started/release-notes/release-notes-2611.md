---
title: "November 2026 Release Notes | Cloud"
slug: /release-notes-2611
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "(placeholder) | Cloud"
type: origin
displayed_sidebar: releasesSidebar
token: cloud-release-notes-2611
sidebar_label: "Nov, 2026"
sidebar_position: 3
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/release-notes-2611/source.md"

---

import Grid from '@site/src/components/Grid';

# November 2026 Release Notes

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **2026-11-30**

    </div>

    <div>

        ## Lake-Search GA

        Lake-Search is now generally available in supported Zilliz-managed Cloud regions for projects on the Enterprise plan or higher. Lake-Search lets you search data directly in your object storage using Lake-Search clusters.

        - **External collections.** Build indexes and search Parquet, Lance, and Iceberg datasets in place. Refresh an external collection to reflect changes in the source data. For details, refer to [Create an External Collection](/docs/create-external-collection).

        - **Lake-Search clusters.** Explore datasets with vector searches and queries. Clusters start automatically when requests arrive and scale to zero after a configurable idle period. For details, refer to the [Lake-Search cluster guide](/docs/create-lake-search-cluster).

        To get started, see [Quickstart to External Data Lake Search](/docs/quick-start-to-external-data-lake-search) and [Quickstart to Lake-Search (Managed Collection)](/docs/quick-start-to-lake-search).

        For supported regions, refer to [Cloud Providers & Regions](/docs/cloud-providers-and-regions).

    </div>

</Grid>
