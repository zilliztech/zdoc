---
title: "zillizcloud_byoc_vpc_endpoint_service (Data Source) | Cloud"
slug: /terraform/data-sources/zillizcloud_byoc_vpc_endpoint_service
sidebar_label: "zillizcloud_byoc_vpc_endpoint_service"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Get the private endpoint service used to connect a BYOC dataplane to the Zilliz control plane. | Cloud"
sidebar_position: 26
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_byoc_vpc_endpoint_service (Data Source)

Get the private endpoint service used to connect a BYOC dataplane to the Zilliz control plane.

## Schema\{#schema}

- `cloud_id` (String) **Required**\
    Cloud provider ID, for example aws.
- `endpoint_service` (String) **Read-only**\
    Full private endpoint service name.
- `region` (String) **Required**\
    Cloud-native region, for example ap-southeast-7.