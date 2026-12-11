---
title: "zillizcloud_private_endpoint_whitelist (Resource) | Cloud"
slug: /terraform/resources/zillizcloud_private_endpoint_whitelist
sidebar_label: "zillizcloud_private_endpoint_whitelist"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Adds an external cloud account to the private link endpoint whitelist. Limitations: The upstream API only supports adding whitelist entries; there is no list or delete API.Read is a no-op — drift cannot be detected.Destroy is a no-op — the whitelist entry is not removed from Zilliz Cloud; only from Terraform state.Because the resource ID is set to project_id, at most one whitelist resource may be declared per project. | Cloud"
sidebar_position: 17
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_private_endpoint_whitelist (Resource)

Adds an external cloud account to the private link endpoint whitelist.
Limitations:
The upstream API only supports adding whitelist entries; there is no list or delete API.Read is a no-op — drift cannot be detected.Destroy is a no-op — the whitelist entry is not removed from Zilliz Cloud; only from Terraform state.Because the resource ID is set to project_id, at most one whitelist resource may be declared per project.

## Example Usage\{#example-usage}

```terraform
# NOTE: Destroy is a no-op - the whitelist entry is not removed from Zilliz Cloud
# on `terraform destroy`. Manual cleanup via console or support is required.
resource "zillizcloud_private_endpoint_whitelist" "azure" {
  project_id    = "proj-xxxxxxxxxxxxxxxxxxxxxxxx"
  region_id     = "azure-eastus2"
  outer_user_id = "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
}
```

## Schema\{#schema}

- `id` (String) **Read-only**
- `outer_user_id` (String) **Required**\
    External cloud account identifier (Azure Subscription ID, Alibaba/Tencent/Huawei Account ID).
- `project_id` (String) **Required**\
    Project ID. Also serves as the resource ID.
- `region_id` (String) **Required**\
    Cloud region ID.