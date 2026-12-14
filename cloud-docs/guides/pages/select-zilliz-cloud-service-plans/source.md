---
title: "Deployment and Plan Comparison"
description: "Zilliz Cloud offers multiple deployment and project plan options to match different workload, reliability, compliance, data sovereignty, and infrastructure requirements."
---

# Deployment and Plan Comparison

Zilliz Cloud offers multiple deployment and project plan options to match different workload, reliability, compliance, data sovereignty, and infrastructure requirements.

Before deploying any resources, you need to first decide whether to use **SaaS** or **BYOC**. This determines who operates the infrastructure and where the data-plane environment runs.

- If you choose SaaS, you then select a project plan that defines the features, SLA, and compliance capabilities available to resources in that project.

- If you choose BYOC, feature support aligns with the SaaS Business Critical plan.

<include target="saas">

Use this guide to compare Zilliz Cloud plans and choose the right plan before [creating a project](/docs/manage-projects).

</include>

## Select Deployment (SaaS vs. BYOC)

| **Decision factor** | **Choose SaaS if...** | **Choose BYOC if...** |
| --- | --- | --- |
| Infrastructure ownership | You prefer Zilliz to operate the infrastructure. | Your organization must own the cloud account, VPC/VNet, and data-plane environment. |
| Data sovereignty | Region-level control is enough. | Data must stay in your own cloud account. |
| Networking | Public endpoint or standard private networking is acceptable. | You need customer VPC/VNet-local access and private endpoint patterns. |
| Compliance | SaaS plan controls meet your requirements. | Your requirements demand customer-controlled infrastructure or stricter cloud governance. |
| Cost model | You prefer packaged SaaS billing. | You want to combine Zilliz BYOC pricing with your own cloud-provider discounts and commitments. |
| Operations | You want the lowest operational burden. | You can manage shared cloud, network, storage, and security responsibilities. |

## Select Plan

If you choose BYOC, you do not need to further choose the plan. The feature support for BYOC is the same as the SaaS Business Critical plan. If you choose SaaS deployment, you need to select a plan from the following options:

- **Standard:** The Standard plan is tailored for non-critical workloads. It is best suited for prototypes and testing environments. See [Zilliz Cloud Pricing](https://zilliz.com/pricing) for details.

- **Enterprise:** The Enterprise plan provides enterprise-grade reliability and controls. It is best suited for production applications. See [Zilliz Cloud Pricing](https://zilliz.com/pricing) for details.

- **Business Critical**: The Business Critical plan is regulated-ready with maximum resilience. It is best suited for healthcare, finance, mission-critical systems. To select the Business Critical plan, [contact sales](http://zilliz.com/contact-sales).

<include target="saas">

<table>
   <tr>
     <th><p><strong>Feature</strong></p></th>
     <th><p><strong>Standard (SaaS)</strong></p></th>
     <th><p><strong>Enterprise (SaaS)</strong></p></th>
     <th><p><strong>Business Critical (SaaS) and BYOC</strong></p></th>
   </tr>
   <tr>
     <td><p>Uptime SLA</p></td>
     <td><p>--</p></td>
     <td><p>99.95%</p></td>
     <td><ul><li><p>Business Critical: 99.99% (If multi-replica is enabled)</p></li><li><p>BYOC: 99.95%</p></li></ul></td>
   </tr>
   <tr>
     <td><p><a href="./manual-scaling">Manual scaling</a></p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p>Auto-scaling (including <a href="./scheduled-scaling">scheduled</a> and <a href="./auto-scaling">dynamic</a> scaling)</p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./auto-scaling">Replica</a></p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./global-cluster-explained">Global cluster</a></p></td>
     <td><p>❌</p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./create-lake-search-cluster">Lake-Search</a></p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./external-volume">Volume</a></p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p>Migration</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="/docs/metrics-alerts-reference">Metrics & alerts</a></p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p>Observability integrations (<a href="/docs/integrate-with-datadog">Datadog</a>, <a href="/docs/prometheus-monitoring">Prometheus</a>)</p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./manage-snapshots">Snapshot</a></p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./create-backup">Basic backup & restore</a></p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p>Cross-region backup</p></td>
     <td><p>❌</p></td>
     <td><p>❌</p></td>
     <td><p>✅</p><Admonition type="info" title="Note"> Cross-region backup is currently not supported in BYOC. </Admonition></td>
   </tr>
   <tr>
     <td><p>Storage integrations (AWS S3, Google Cloud Storage, Azure Blob Storage)</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="/docs/access-control-overview">Role-based access control (RBAC)</a></p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./single-sign-on">Single sign-on (SSO)</a></p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./scim-provisioning-overview">SCIM (System for Cross-domain Identity Management)</a></p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./setup-console-ip-allowlist">Console IP allowlist</a></p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p>Cluster IP allowlist</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p><Admonition type="info" title="Note"> Cluster IP allowlist is currently not supported in BYOC. </Admonition></td>
   </tr>
   <tr>
     <td><p>Private endpoints</p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="/docs/cmek">Customer-managed encryption key (CMEK)</a></p></td>
     <td><p>❌</p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./audit-logs">Audit logs</a></p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./access-log-overview">Access logs</a></p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
</table>

</include>

<include target="paas">

<table>
   <tr>
     <th><p><strong>Feature</strong></p></th>
     <th><p><strong>Standard (SaaS)</strong></p></th>
     <th><p><strong>Enterprise (SaaS)</strong></p></th>
     <th><p><strong>Business Critical (SaaS) and BYOC</strong></p></th>
   </tr>
   <tr>
     <td><p>Uptime SLA</p></td>
     <td><p>--</p></td>
     <td><p>99.95%</p></td>
     <td><ul><li><p>Business Critical: 99.99% (If multi-replica is enabled)</p></li><li><p>BYOC: 99.95%</p></li></ul></td>
   </tr>
   <tr>
     <td><p><a href="./manual-scaling">Manual scaling</a></p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p>Auto-scaling (including <a href="./scheduled-scaling">scheduled</a> and <a href="./auto-scaling">dynamic</a> scaling)</p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./auto-scaling">Replica</a></p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./global-cluster-explained">Global cluster</a></p></td>
     <td><p>❌</p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./create-lake-search-cluster">Lake-Search</a></p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./external-volume">Volume</a></p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p>Migration</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="/docs/byoc/metrics-alerts-reference">Metrics & alerts</a></p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p>Observability integrations (<a href="/docs/integrate-with-datadog">Datadog</a>, <a href="/docs/byoc/prometheus-monitoring">Prometheus</a>)</p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="/docs/manage-snapshots">Snapshot</a></p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./create-backup">Basic backup & restore</a></p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p>Cross-region backup</p></td>
     <td><p>❌</p></td>
     <td><p>❌</p></td>
     <td><p>✅</p><Admonition type="info" title="Note"> Cross-region backup is currently not supported in BYOC. </Admonition></td>
   </tr>
   <tr>
     <td><p>Storage integrations (AWS S3, Google Cloud Storage, Azure Blob Storage)</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="/docs/byoc/access-control-overview">Role-based access control (RBAC)</a></p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./single-sign-on">Single sign-on (SSO)</a></p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./scim-provisioning-overview">SCIM (System for Cross-domain Identity Management)</a></p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./setup-console-ip-allowlist">Console IP allowlist</a></p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p>Cluster IP allowlist</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p><Admonition type="info" title="Note"> Cluster IP allowlist is currently not supported in BYOC. </Admonition></td>
   </tr>
   <tr>
     <td><p>Private endpoints</p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="/docs/byoc/cmek">Customer-managed encryption key (CMEK)</a></p></td>
     <td><p>❌</p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./audit-logs">Audit logs</a></p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
   <tr>
     <td><p><a href="./access-log-overview">Access logs</a></p></td>
     <td><p>❌</p></td>
     <td><p>✅</p></td>
     <td><p>✅</p></td>
   </tr>
</table>

</include>
