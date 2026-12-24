---
title: "imports | Cloud"
slug: /cloud-sdk/services/imports
sidebar_label: "imports"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Operations on the global control plane for imports. | Cloud"
sidebar_position: 116
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# imports

Operations on the global control plane for imports.

The `imports` mount exposes the `GeneratedImportsClient` class, defined in `zilliz_sdk.control._generated.global_plane.imports`, for managing import operations on the global control plane.

## Client\{#client}

```python
zilliz_sdk.control._generated.global_plane.imports.GeneratedImportsClient
```

- Client: `GeneratedImportsClient` — `client.imports`
- Global control plane

## Methods\{#methods}
- [`create_import_job()`](./imports/create_import_job.md)
- [`get_import_job_progress()`](./imports/get_import_job_progress.md)
- [`iter_imports()`](./imports/iter_imports.md)
- [`list_imports()`](./imports/list_imports.md)
