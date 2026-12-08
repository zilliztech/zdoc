# Sample Cloud Guide

Configure cluster roles on {{var.cloud_name}} {{var.milvus_version}} via <UI>Access Control</UI>.

## Overview {#custom-overview}

Read [Sibling Page](./sibling-page#target-sec) first.

![Architecture diagram](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef.png)

<include target="saas">

This line is included only in Serverless guides.

</include>

<NextChannel action="include">

## Prerequisites

{{fragments/prereq.md}}

</NextChannel>

<NextChannel action="exclude">

## Prerequisites

Legacy prerequisites apply to current channel.

</NextChannel>

```python
# current-channel-start
client.create_role(role_name="readonly")
# current-channel-end
# next-channel-start
# include-next-line paas
client.create_role(role_name="byoc_readonly")
# include-next-line saas
client.create_role(role_name="cloud_readonly")
# next-channel-end
```
