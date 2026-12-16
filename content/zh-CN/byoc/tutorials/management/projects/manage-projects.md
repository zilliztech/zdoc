---
title: "项目管理 | BYOC"
slug: /manage-projects
sidebar_label: "项目管理"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "在 Zilliz Cloud 中，项目位于组织和集群层级之间，用于分组集群、Volume 和相关资源。同一项目下所有资源都部署在同一云地域中。 | BYOC"
type: origin
token: zh-manage-projects
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/manage-projects/source.md"
displayed_sidebar: default

---

import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# 项目管理

在 Zilliz Cloud 中，项目位于组织和集群层级之间，用于分组集群、Volume 和相关资源。同一项目下所有资源都部署在同一云地域中。

您可以根据业务需求创建多个项目。例如，如果您的公司提供多媒体推荐服务，您可以为视频推荐服务创建一个项目，为音乐推荐服务创建另一个项目。本指南将介绍如何管理项目。

每个 BYOC 项目对应一个云地域中的一个 Kubernetes 集群。跨区域操作不受支持。如需在多个地域进行运维，可以考虑在这些区域都部署 BYOC 项目。

## 添加项目地域\{#add-project-regions}

如果您的应用面向不同地理位置的用户，您可以为项目添加地域，将集群部署在更靠近用户的位置，以降低访问延迟。

- **通过 RESTful API**

    ```bash
    export BASE_URL="https://api.cloud.zilliz.com.cn"
    export TOKEN="YOUR_API_KEY"

    curl --request POST \
         --url "${BASE_URL}/v2/projects/proj-a0195d6acacaf2bb985173/regions" \
         --header "Authorization: Bearer ${TOKEN}" \
         --header "Accept: application/json" \
         --header "Content-Type: application/json" \
         --data-raw '{
            "regions": ["ali-cn-hangzhou"]
          }'
    ```

    以下为返回结果示例。

    ```bash
    {
      "code": 0,
      "data": {
        "projectId": "proj-a0195d6acacaf2bb985173",
        "regions": ["ali-cn-hangzhou", "ali-cn-shanghai"]
      }
    }
    ```

- **通过 Web console**

    ![MHR4wgt3BhdGGjbvgp3crJmqnVf](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/MHR4wgt3BhdGGjbvgp3crJmqnVf.png)

    <Procedures>

    1. 选择目标项目，并点击**...**

    1. 点击**添加区域**。

    1. 选择地域并点击**添加**。

    </Procedures>

## 删除项目地域\{#delete-project-regions}

您可以删除多地域项目的地域。

- **通过 RESTful API**

    ```bash
    curl -i --request DELETE \
        --url "${BASE_URL}/v2/projects/proj-a0195d6acacaf2bb985173/regions/ali-cn-hangzhou" \
        --header "Authorization: Bearer ${TOKEN}" \
        --header "accept: application/json"
    ```

    以下为输出结果。

    ```bash
    {
      "code": 0,
      "data": ["ali-cn-hangzhou"]
    }
    ```

- **通过 Web 控制台**

    ![AreXwfoJvhIFcYbYbhHcxbVCnRc](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/AreXwfoJvhIFcYbYbhHcxbVCnRc.png)

    <Procedures>

    1. 进入目标组织，在左侧导航栏中点击 **项目**。

    1. 找到目标项目，点击其 **操作** 列中的 **...**，选择 **移除地域**。

    1. 在 **移除地域** 对话框中，选择要移除的地域。

    1. 点击 **移除**。

    </Procedures>

## 查看全部项目\{#view-all-projects}

您可以查看在您的权限范围内的所有项目的列表。

- **通过 RESTful API**

    以下示例查看当前组织下的全部项目。详情请参考[查看项目列表](/reference/restful/list-projects-v2)。

    ```bash
    export TOKEN="YOUR_API_KEY"

    curl --request GET \
    --url "${BASE_URL}/v2/projects" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Accept: application/json" \
    --header "Content-Type: application/json"
    ```

    以下为输出结果。

    ```bash
    {
        "code": 0,
        "data": [
            {
                "projectName": "Default Project",
                "projectId": "proj-xxxxxxxxxxxxxxxxxxxxxxx",
                "regionIds": [
                    "ali-cn-hangzhou"
                ],
                "instanceCount": 2,
                "createTime": "2023-08-16T07:34:06Z",
                "plan": "Enterprise",
                "orgType": "SAAS",
                "description": "A project for organizing clusters and resources."
            }
        ]
    }
    ```

- **通过 Web 控制台**

    ![XJTIwuEapharu1bRUmCcICTsnEo](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/XJTIwuEapharu1bRUmCcICTsnEo.png)

    <Procedures>

    1. 切换至目标组织。

    1. 在左侧导航栏中点击 **项目**，查看该组织下的项目列表。

    </Procedures>

## 查看项目详情\{#view-project-details}

您还可以查看某个项目的具体详情。

- **通过 RESTful API**

    以下示例查看项目 `proj-xxxxxxxxxxxxxxx` 的详细信息。详情请参考[查看项目详情](/reference/restful/describe-project-v2)。

    ```bash
    export TOKEN="YOUR_API_KEY"
    export projectId="proj-xx"

    curl --request GET \
    --url "${BASE_URL}/v2/projects/${projectId}" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Content-Type: application/json"
    ```

    以下为输出结果。

    ```json
    {
        "code": 0,
        "data": {
            "projectId": "proj-x",
            "projectName": "My Project",
            "regionIds": [
                "ali-cn-hangzhou"
            ],
            "instanceCount": 2,
            "createTime": "2023-08-16T07:34:06Z",
            "plan": "Enterprise",
            "orgType": "SAAS",
            "description": "A project for organizing clusters and resources."
        }
    }
    ```

- **通过 Web 控制台**

    您可以在项目列表页查看项目名称、版本、集群数量、创建时间。您还可以点击某个项目，查看项目下的集群信息。

    ![LT20bwZ0lolQiqxAUC3cyc5dnAg](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/lt20bwz0lolqiqxauc3cyc5dnag.png "LT20bwZ0lolQiqxAUC3cyc5dnAg")

## 编辑项目详情\{#edit-project-details}

要重命名项目或者修改项目描述，您必须是[组织管理员](./manage-platform-roles#manage-organization-roles)。您可以通过 Web 控制台编辑项目详情。

<Supademo id="cmhiwsw4r607mfati5u089sae" title=""  />

<Procedures>

1. 进入目标组织的 **项目** 页面，找到目标项目。

1. 在 **操作** 栏中点击 **...**，选择 **编辑详情**。

1. 在弹出的对话框中，修改项目名称或描述，然后点击 **保存**。

1. 页面右上角出现成功提示，即表示修改成功。

</Procedures>

## 删除项目\{#delete-a-project}

要删除项目，您必须是[组织管理员](./manage-platform-roles#manage-organization-roles)。删除项目前，您需要先删除该项目下的所有[集群](./manage-cluster#drop-cluster)。

项目一旦删除，该项目下的所有数据和资源将被清理。该操作不可撤销。

您可以通过 Web 控制台删除项目。

<Supademo id="cmhiwxmer60exfati32g2fbdi" title=""  />

<Procedures>

1. 进入目标组织的 **项目** 页面，找到目标项目。

1. 在 **操作** 栏中点击 **...**，选择 **删除**。

1. 在弹出的对话框中，输入项目名称以确认删除，然后点击 **删除**。

1. 页面右上角出现成功提示，即表示项目已删除。

</Procedures>

