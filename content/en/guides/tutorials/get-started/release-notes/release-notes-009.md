---
title: "Release Notes (Dec 5, 2022) | Cloud"
slug: /release-notes-009
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "We are pleased to announce the general availability of a significant update to Zilliz Cloud. This release introduces a new console for Zilliz Cloud services, supports new cloud regions, and allows secure cluster access through private links. | Cloud"
type: origin
displayed_sidebar: releasesSidebar
token: cloud-release-notes-009
sidebar_label: "December 5, 2022"
sidebar_position: 41
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/release-notes-009/source.md"

---

# Release Notes (Dec 5, 2022)

We are pleased to announce the general availability of a significant update to Zilliz Cloud. This release introduces a new console for Zilliz Cloud services, supports new cloud regions, and allows secure cluster access through private links.

- New UI for Zilliz Cloud services

    With this release, we are pleased to introduce the new UI for Zilliz Cloud. A tree-based navigation structure in the brand-new UI offers you much more intuitive guidance. All the functionalities are organized into five categories:

    All these functions are now available in a 90-day free trial on Zilliz Cloud. [Try Now!](https://cloud.zilliz.com/)

- Support AWS region **US-East-2**

    We are pleased to announce that Zilliz Cloud now supports service deployment on a new AWS region **US-East-2**. Currently, the supported regions are AWS **US-West-2** and **US-East-2**.

- Private link

    Private link provides a private connection from your application to a database. The private link solution caters to the need for private, more secure, and more efficient connectivity to Zilliz Cloud services.

    To set up a database connection with a private link, you need to register your VPC endpoint with Zilliz Cloud to create a private link and map the link to the DNS name of the endpoint.

    For details, refer to [Set up a PrivateLink (AWS)](/docs/setup-a-private-link-aws).

- Data import from large files

    We are pleased to announce that Zilliz Cloud now supports data import from large files. You can bulk-insert data into your collection from a file up to 512 MB. The files can be located either in an S3 bucket or on your local disk.

    For details, refer to [Data Import Hands-On](/docs/data-import-zero-to-hero).
