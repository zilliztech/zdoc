---
title: "Cluster Credentials | Cloud"
slug: /cluster-credentials
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud authenticates your identity using a token. A token can be either the cluster credential or an API key. This guide introduces authentication with cluster credentials. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-cluster-credentials
sidebar_label: "Cluster Credentials"
sidebar_position: 76
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/cluster-credentials/source.md"

---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import Procedures from '@site/src/components/Procedures';

# Cluster Credentials

Zilliz Cloud authenticates your identity using a token. A token can be either the cluster credential or an API key. This guide introduces authentication with cluster credentials.

A cluster credential consists of a username and password pair (`user:password`), utilized to authenticate and authorize your requests for cluster interaction.

When setting up a cluster, Zilliz Cloud creates the default cluster user `db_admin` with the `Admin` role, granting full cluster access. The password of the default user will only be shown once during cluster creation, so it is crucial to note it down and securely store it in an appropriate location.

Beyond the default `db_admin` user, you can also [create](./cluster-users#create-a-cluster-user) more cluster users with corresponding password for authentication.

## Reset Password\{#reset-password}

If you forget a user's password or suspect it has been leaked, you can reset the password.

- **Reset user password on the console**

    ![reset-cluster-user-password](https://zdoc-images.s3.us-west-2.amazonaws.com/reset-cluster-user-password.png "reset-cluster-user-password")

    <Procedures>

    1. Navigate to your target cluster.

    1. Switch to the **Users** tab.

    1. Click on **...** under **Actions**.

    1. Click on **Reset Password**.

    1. Enter the new password and click on **Confirm**.

    </Procedures>

- **Reset user password programmatically**

    You can use the RESTful API or SDKs to reset user password programmatically.

    <Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"cURL","value":"bash"}]}>
    <TabItem value='python'>

    ```python
    from pymilvus import MilvusClient

    client = MilvusClient(
        uri="https://inxx-xxxxxxxxxxxx.api.gcp-us-west1.zillizcloud.com:19530",
        token="user:password"
    )

    client.update_password(
        user_name="user_1",
        old_password="P@ssw0rd",
        new_password="NewP@ssw0rd"
    )
    ```

    </TabItem>

    <TabItem value='java'>

    ```java
    import io.milvus.v2.service.rbac.request.UpdatePasswordReq;

    UpdatePasswordReq updatePasswordReq = UpdatePasswordReq.builder()
            .userName("user_1")
            .password("P@ssw0rd")
            .newPassword("NewP@ssw0rd")
            .build();
    client.updatePassword(updatePasswordReq);
    ```

    </TabItem>

    <TabItem value='go'>

    ```go
    import (
        "context"
        "fmt"

        "github.com/milvus-io/milvus/client/v3/milvusclient"
    )

    ctx := context.Background()

    client, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
        Address: "https://inxx-xxxxxxxxxxxx.api.gcp-us-west1.zillizcloud.com:19530",
        APIKey:  "user:password",
    })
    if err != nil {
        fmt.Println(err.Error())
        // handle error
    }
    defer client.Close(ctx)

    err = client.UpdatePassword(ctx, milvusclient.NewUpdatePasswordOption("user_1", "P@ssw0rd", "NewP@ssw0rd"))
    if err != nil {
        fmt.Println(err.Error())
        // handle error
    }
    ```

    </TabItem>

    <TabItem value='rust'>

    ```rust
    use milvus::v2::prelude::*;

    let client = ClientV2::new(&ConnectConfig::new()
        .uri("https://inxx-xxxxxxxxxxxx.api.gcp-us-west1.zillizcloud.com:19530")
        .token("user:password")).await?;

    client.update_password(UpdatePasswordRequest::builder()
        .username("user_1")
        .old_password("P@ssw0rd")
        .new_password("NewP@ssw0rd")
        .build()?).await?;
    ```

    </TabItem>

    <TabItem value='c++'>

    ```c++
    #include <iostream>
    #include "milvus/MilvusClientV2.h"

    auto client = milvus::MilvusClientV2::Create();

    milvus::ConnectParam connect_param{"https://inxx-xxxxxxxxxxxx.api.gcp-us-west1.zillizcloud.com:19530", "user:password"};
    auto status = client->Connect(connect_param);
    if (!status.IsOk()) {
        std::cout << status.Message() << std::endl;
    }

    status = client->UpdatePassword(
        milvus::UpdatePasswordRequest()
            .WithUserName("user_1")
            .WithOldPassword("P@ssw0rd")
            .WithNewPassword("NewP@ssw0rd")
    );

    if (!status.IsOk()) {
        std::cout << status.Message() << std::endl;
    }
    ```

    </TabItem>

    <TabItem value='javascript'>

    ```javascript
    client.updateUser({
       username: 'user_1',
       newPassword: 'NewP@ssw0rd',
       oldPassword: 'P@ssw0rd',
     })
    ```

    </TabItem>

    <TabItem value='bash'>

    ```bash
    curl --request POST \
    --url "${CLUSTER_ENDPOINT}/v2/vectordb/users/update_password" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Content-Type: application/json" \
    -d '{
        "newPassword": "NewP@ssw0rd",
        "userName": "user_1",
        "password": "P@ssw0rd"
    }'
    ```

    </TabItem>
    </Tabs>
