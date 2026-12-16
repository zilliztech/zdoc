---
title: "Migrate from Milvus to Zilliz Cloud | Cloud"
slug: /migrate-from-milvus
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Milvus is an open-source vector database optimized for scalable similarity search and AI applications. Known for its high performance and ease of use, it is widely used for managing large-scale vector data. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-migrate-from-milvus
sidebar_label: "Migrate from Milvus"
sidebar_position: 42
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/migrate-from-milvus/source.md"

---

import DocCardList from '@theme/DocCardList';

# Migrate from Milvus to Zilliz Cloud

[Milvus][milvus-docs] is an open-source vector database optimized for scalable similarity search and AI applications. Known for its high performance and ease of use, it is widely used for managing large-scale vector data.

Zilliz Cloud simplifies deployment and maintenance by offering managed Milvus services, enabling easy migration of your existing Milvus deployments to the cloud. By connecting to your Milvus instance or uploading backups, you can transfer your vector data to Zilliz Cloud.


You can skip index creation when migrating [via endpoint](./via-endpoint). Backup file and backup tool migrations do not support this option.


Zilliz Cloud provides the following methods for migrating your data from Milvus:

<DocCardList />

[milvus-docs]: https://milvus.io/docs
