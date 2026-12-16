---
title: "FAQ: Backup and Restore | Cloud"
slug: /faq-backup-and-restore
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This topic lists the possible issues that you may encounter while backing up and restoring data on Zilliz Cloud and the corresponding solution. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-faq-backup-and-restore
sidebar_label: "FAQ: Backup and Restore"
sidebar_position: 16
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/faq-backup-and-restore/source.md"

---

# FAQ: Backup and Restore

This topic lists the possible issues that you may encounter while backing up and restoring data on Zilliz Cloud and the corresponding solution.

## Contents\{#contents}

- [Is the backup feature available in the Standard plan?](#is-the-backup-feature-available-in-the-standard-plan)
- [Can I choose the Milvus version when restoring a cluster backup?](#can-i-choose-the-milvus-version-when-restoring-a-cluster-backup)

## FAQs\{#faqs}

### Is the backup feature available in the Standard plan?\{#is-the-backup-feature-available-in-the-standard-plan}

Yes. Creating backups is available to **Dedicated** clusters in a **Standard** project.

### Can I choose the Milvus version when restoring a cluster backup?\{#can-i-choose-the-milvus-version-when-restoring-a-cluster-backup}

- Available options depend on the backup, the source cluster’s region, and backup and feature compatibility. Options may include a stable (GA) version, a public preview version, or the original version recorded in the backup.

- The original version is available only if the backup is within the supported restore window and meets compatibility requirements.
