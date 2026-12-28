---
displayed_sidebar: restfulSidebar
slug: /restful
title: RESTful API Overview
description: Zilliz Cloud offers RESTful APIs for you to manipulate your clusters, collections, and data stored in them.
beta: FALSE
notebook: FALSE
sidebar_label: RESTful API Reference
sidebar_position: 0
keywords: 
    - zilliz cloud
    - zilliz
    - cloud
    - api
    - restful
    - overview
---

import Admonition from '@theme/Admonition';


# RESTful API Overview

Zilliz Cloud offers RESTful APIs for you to manipulate your clusters, collections, and data stored in them. 

Zilliz Cloud uses the control plane to centralize the management of clusters and related resources, while the data plane is responsible for data storage and processing within a specific collection.

## Control Plane APIs

- When using the Control Plane APIs, you need to use **a valid API key** to authenticate your requests.

    The following is an example of listing all the available cloud providers.

    ```shell
    export API_KEY="xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"

    curl --request GET \
        --url "https://api.cloud.zilliz.com/v2/clouds" \
        --header "Authorization: Bearer ${API_KEY}" \
        --header "accept: application/json" \
        --header "content-type: application/json"
    ```

## Data Plane APIs

- When using the Data Plane APIs, you can use **either a valid API key or a valid pair of cluster username and password** to authenticate your requests.

    The following is an example of listing all the available collections in the specified cluster.

    ```shell
    export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"
    export TOKEN="db_admin:xxxxxxxxxxxx"

    curl --request GET \
        --url "${CLUSTER_ENDPOINT}/v2/vectordb/collections/list" \
        --header "Authorization: Bearer ${TOKEN}" \
        --header "accept: application/json" \
        --header "content-type: application/json" \
        -d '{}'
    ```

## OpenAPI Specification

Download the OpenAPI specification (V2) for the current release of Zilliz Cloud.

- [Zilliz Cloud OpenAPI specification (V2)](/openapi/zilliz-v2.json)
