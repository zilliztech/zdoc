---
title: "Data Transfer Cost | Cloud"
slug: /data-transfer-cost
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Data transfer can be traffic coming into Zilliz Cloud, leaving Zilliz Cloud out into the internet, or in between two resources within Zilliz Cloud. Data transfer costs in Zilliz Cloud are billed based on the amount of data transferred. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-data-transfer-cost
sidebar_label: "Data Transfer"
sidebar_position: 114
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/data-transfer-cost/source.md"

---

import Admonition from '@theme/Admonition';

# Data Transfer Cost

Data transfer can be traffic coming into Zilliz Cloud, leaving Zilliz Cloud out into the internet, or in between two resources within Zilliz Cloud. Data transfer costs in Zilliz Cloud are billed based on the amount of data transferred.

<Admonition type="info" title="Notes">

Each organization receives a &#36;10 monthly data transfer discount, covering the first 100 GB.

</Admonition>

The following table compares the different data transfer types.

<table>
   <tr>
     <th><p><strong>Data Transfer Type</strong></p></th>
     <th><p><strong>Description</strong></p></th>
     <th><p><strong>Pricing</strong></p></th>
   </tr>
   <tr>
     <td><p><strong>Internet egress</strong></p></td>
     <td><p>Public Internet egress is outbound traffic from a Zilliz Cloud cluster to the public Internet or to another cloud provider when accessed through the public endpoint. </p><p>This occurs when read, write, query, or migration traffic through the public endpoint leaves the current cloud provider’s network. </p><p>Traffic that remains within the same cloud provider’s backbone (e.g., cross-region) is billed separately as cross-region data transfer, not Internet egress.</p></td>
     <td><p>The most expensive and the cost is determined by the source destination.</p><p>For detailed rates, see <a href="https://zilliz.com/pricing/pricing-guide">Zilliz Cloud Pricing Guide</a>.</p></td>
   </tr>
   <tr>
     <td><p><strong>Cross-region</strong></p></td>
     <td><p>Cross-region data transfer refers to data moved between different regions of the same cloud provider. This includes:</p><ul><li><p>Cross-region cluster migration</p></li><li><p>Cross-region backup</p></li></ul><p>Traffic to clusters in other regions of the same cloud provider when accessed via the public endpoint.</p></td>
     <td><ul><li><p>For AWS, the cost is determined by the source continent.</p></li><li><p>For Azure and Google Cloud, the cost is determined by both the source and destination continents.</p></li></ul><p>For detailed rates, see <a href="https://zilliz.com/pricing/pricing-guide">Zilliz Cloud Pricing Guide</a>.</p></td>
   </tr>
   <tr>
     <td><p><strong>Intra-region</strong></p></td>
     <td><p>Intra-region data transfer refers to the transfer of data between within the same region of a cloud provider. This includes:</p><ul><li><p>Forwarding audit logs to intra-region cloud object storage</p></li><li><p>Data migration between Zilliz Cloud clusters deployed in the same region.</p></li></ul></td>
     <td><p>Free</p></td>
   </tr>
</table>

## Sources of data transfer cost\{#sources-of-data-transfer-cost}

You will be billed for data transfer in the following scenarios:

- Operations like [search](./single-vector-search)/[query](./get-and-scalar-query)

- Forwarding [audit logs](./audit-logs) to cloud object storage

- [Offline migration](./offline-migration)

- [Cross-region backup](/docs/backup-to-other-regions)

- Use third-party model providers, such as [OpenAI](./openai), [Voyage AI](./voyage-ai), and [Cohere](./cohere), for data ingestion, search, query, and reranking.

<Admonition type="info" title="Note">

If the data transfer occurs within the same cloud region, the cost may be &#36;0.

If you use a private endpoint to conduct operations like search or query, no data transfer cost will incur.

</Admonition>

## Cost calculation\{#cost-calculation}

```plaintext
Data Transfer Cost = Data Transfer Unit Price × Transferred Data Size
```

- **Data Transfer Unit Price**: Determined by cluster cloud provider and region, data transfer type (public internet, cross-region, or intra-region). For detailed rates, see [Zilliz Cloud Pricing Guide](https://zilliz.com/pricing/pricing-guide).

- **Transferred Data Size**: Measured in GB and calculated based on the size of the data sent over the network.

## Examples\{#examples}

The following are some examples to help you understand how storage costs are calculated.

### Example 1: Public internet egress\{#example-1-public-internet-egress}

Suppose your cluster is deployed in AWS us-east-1 (Virginia) and you return search results to clients via the public internet:

- **Transferred Data Size**: 500 GB over one month

- **Transfer Type**: Public Internet Egress

- **Source Continent**: North America

- **Unit Price**: &#36;0.09/GB (based on public internet egress rate from North America)

The data transfer cost is `$0.09 × 500 = $45.00`.

### Example 2: Cross-region transfer\{#example-2-cross-region-transfer}

Suppose your cluster is deployed in GCP us-west1 (Oregon) and you need to back up this cluster to 2 different regions, GCP us-central1 (Iowa) and GCP europe-west3 (Frankfurt):

- **Backup File Size**: 20 GB

- **Transfer Type**: Cross-region Transfer

- **Source Continent**: North America

- **Destination Continent**: North America & Europe

- **Unit Price**:

    - Data transfer from North America (GCP us-west1) to North America (GCP us-central1) is billed at the rate of **&#36;0.02/GB**.

    - Data transfer from North America (GCP us-west1) to Europ (GCP europe-west3) is billed at the rate of **&#36;0.05/GB**.

The data transfer cost is `$0.02 × 20 + $0.05 x 20 = $1.40`.

### Example 3: Intra-region transfer\{#example-3-intra-region-transfer}

Suppose you have enabled audit logging for your cluster deployed in AWS us-east-1 (Virginia) and you need to forward the audit logs of this cluster to an AWS S3 bucket created in the same cloud region. The data transfer cost in this case will be **&#36;0** because intra-region data transfer is free of charge.
