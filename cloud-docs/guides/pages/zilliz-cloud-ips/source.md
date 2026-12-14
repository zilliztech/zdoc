---
title: "Zilliz Cloud IPs"
description: "Zilliz Cloud pulls data from your data sources and sends it to target clusters using a set of fixed IP addresses. To ensure that Zilliz Cloud can do this, you must safelist these IP addresses in your firewall"
---

# Zilliz Cloud IPs

Zilliz Cloud pulls data from your data sources and sends it to target clusters using a set of fixed IP addresses. To ensure that Zilliz Cloud can do this, you must safelist these IP addresses in your firewall:

- Zilliz Cloud service IP addresses

- The IP addresses for the cloud region where your target cluster resides

## Zilliz Cloud service IP addresses

<RegionIps scope="service" />

## Target cluster region IP addresses

Safelist the IP addresses corresponding to the cloud service provider and region of your target Zilliz Cloud cluster.

### AWS

<RegionIps provider="aws" />

### GCP

<RegionIps provider="gcp" />

### Azure

<RegionIps provider="azure" />
