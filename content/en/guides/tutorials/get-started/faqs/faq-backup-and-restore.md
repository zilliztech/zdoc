---
title: "FAQ: Backup and Restore | CLOUD"
slug: /faq-backup-and-restore
sidebar_label: "FAQ: Backup and Restore"
beta: FALSE
notebook: FALSE
description: "This topic lists the possible issues that you may encounter while backing up and restoring data on Zilliz Cloud and the corresponding solution. | CLOUD"
type: origin
token: EV41wG08BiOWW8kbo9xcTGoPnKd
sidebar_position: 7
displayed_sidebar: default

---

# FAQ: Backup and Restore

This topic lists the possible issues that you may encounter while backing up and restoring data on Zilliz Cloud and the corresponding solution.

## Contents

- [Is the backup feature available in the Standard plan?](#is-the-backup-feature-available-in-the-standard-plan)
- [Can I choose the Milvus version when restoring a cluster backup?](#can-i-choose-the-milvus-version-when-restoring-a-cluster-backup)

## FAQs




### Is the backup feature available in the Standard plan?\{#is-the-backup-feature-available-in-the-standard-plan}

Yes. Creating backups is available to **Dedicated** clusters in a **Standard** project.

### Can I choose the Milvus version when restoring a cluster backup?\{#can-i-choose-the-milvus-version-when-restoring-a-cluster-backup}

- Available options depend on the backup, the source cluster’s region, and backup and feature compatibility. Options may include a stable (GA) version, a public preview version, or the original version recorded in the backup.

- The original version is available only if the backup is within the supported restore window and meets compatibility requirements.
