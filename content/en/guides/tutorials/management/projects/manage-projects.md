---
title: "Manage Projects | Cloud"
slug: /manage-projects
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "In Zilliz Cloud, a project serves as a logical container within an organization, grouping clusters, volumes, and related resources. All resources within a project share the same cloud provider and region. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-manage-projects
sidebar_label: "Projects"
sidebar_position: 18
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/manage-projects/source.md"

---

import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# Manage Projects

In Zilliz Cloud, a project serves as a logical container within an organization, grouping clusters, volumes, and related resources. All resources within a project share the same cloud provider and region.

You can create multiple projects tailored to different aspects of your business. For example, if your company offers multimedia recommendation services, you can create one project for video recommendations and another for music recommendations.


This guide will walk you through the steps of managing projects.


## Create a project\{#create-a-project}

Each organization comes with a default **Enterprise** project named `Default Project`. During onboarding, you select the cloud region where you want to deploy your workload, and the system automatically creates this default project in that region. Based on your workload and business needs, you can create additional projects. When you create a project, you automatically become the [Project Admin](./manage-platform-roles#predefined-project-roles) of the project.

### Limits\{#limits}

- To create a project, you must be an [Organization Owner](./manage-platform-roles#predefined-organization-roles).

- You can create a maximum of 100 projects in each organization.

### Procedures\{#procedures}

You can create a project via the Zilliz Cloud web console or RESTful API.

- **Via RESTful API**

    The following example shows how to create a project. For details, see [Create Project](/reference/restful/create-project-v2).

    ```bash
    curl --request POST \
    --url "${BASE_URL}/v2/projects" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Request-Timeout: 5" \
    --header "Content-Type: application/json" \
    -d '{
        "projectName": "My Project",
        "plan": "Enterprise",
        "regionIds": [
            "aws-us-east-1"
        ],
        "description": "A project for organizing clusters and resources."
    }'
    ```

    The following is an example output.

    ```bash
    {
        "code": 0,
        "data": {
            "projectId": "proj-x"
        }
    }
    ```

- **Via web console**

    The following demo shows how to create a project on the Zilliz Cloud web console.

    <Supademo id="cmhivxhnz5zctfatifx1jw34l" title=""  />

    <Procedures>

    1. Navigate to your target organization. Click on **Projects** in the left navigation.

    1. Click on **+ Project**.

    1. Configure the project settings.

        The following table describes each parameter used when creating a project.

        | **Parameter** | **Description** |
        | --- | --- |
        | Plan | Select a project plan that best suits your needs. The plan determines available features and the billing. For details about the pricing, plan differences, and how to select a right plan, see [Detailed Plan Comparison](./select-zilliz-cloud-service-plans). |
        | Name | Enter the name of the project to create. |
        | Description (optional) | Enter the description to the project to create, up to 255 characters. |
        | Region | Choose a cloud region to deploy your workload. All resources within the project (eg. clusters, volumes, etc.) are deployed in this region. The region cannot be changed once the project is created. For available regions, see [Cloud Providers & Regions](./cloud-providers-and-regions). |
        | Multi-region (optional) | Available only for **Business Critical** projects. When enabled, you can deploy resources across multiple cloud regions within the same project. This is required if you plan to use the [Global Cluster Explained](./global-cluster-explained) feature. Multi-region can be enabled later when the project is created. |

    </Procedures>

## Add project regions\{#add-project-regions}

If your applications serve users across different geographic locations, you can add regions to your project to deploy clusters closer to your users and reduce latency. A multi-region project is also required to use [Global Cluster](./global-cluster-explained).

- **Via RESTful API**

    ```bash
    export BASE_URL="https://api.cloud.zilliz.com"
    export TOKEN="YOUR_API_KEY"

    curl --request POST \
         --url "${BASE_URL}/v2/projects/proj-a0195d6acacaf2bb985173/regions" \
         --header "Authorization: Bearer ${TOKEN}" \
         --header "Accept: application/json" \
         --header "Content-Type: application/json" \
         --data-raw '{
            "regions": ["gcp-us-west1"]
          }'
    ```

    The following is an example output.

    ```bash
    {
      "code": 0,
      "data": {
        "projectId": "proj-a0195d6acacaf2bb985173",
        "regions": ["aws-us-west-2", "gcp-us-west1"]
      }
    }
    ```

- **Via web console**

    ![Actions menu of a project card with Add Region, Remove Region, Edit Details, and Delete](https://zdoc-images.s3.us-west-2.amazonaws.com/actions-menu-of-a-project-card-with-add-region-remove-region-edit-details-and-delete.png "Actions menu of a project card with Add Region, Remove Region, Edit Details, and Delete")

    <Procedures>

    1. In the left navigation pane, click on **Projects**.

    1. Click on **...** under **Actions**.

    1. Click on **Add region**.

    1. Select the region to add.

        ![Add Region dialog listing current regions and the available regions to add](https://zdoc-images.s3.us-west-2.amazonaws.com/add-region-dialog-listing-current-regions-and-the-available-regions-to-add.png "Add Region dialog listing current regions and the available regions to add")

    1. Click on **Save**.

    </Procedures>

## Delete project regions\{#delete-project-regions}

You can remove regions from a multi-region project.

- **Via RESTful API**

    ```bash
    curl -i --request DELETE \
        --url "${BASE_URL}/v2/projects/proj-a0195d6acacaf2bb985173/regions/gcp-us-west1" \
        --header "Authorization: Bearer ${TOKEN}" \
        --header "accept: application/json"
    ```

    The following is an example output.

    ```bash
    {
      "code": 0,
      "data": ["aws-us-west-2"]
    }
    ```

- **Via Web console**

    ![Actions menu of a project card with Remove Region highlighted](https://zdoc-images.s3.us-west-2.amazonaws.com/actions-menu-of-a-project-card-with-remove-region-highlighted.png "Actions menu of a project card with Remove Region highlighted")

    <Procedures>

    1. In the left navigation pane, click on **Projects**.

    1. Click on **...** under **Actions**.

    1. Click on **Remove region**.

    1. Select the region to remove.

        ![Remove Region dialog with the region selector and the Remove button](https://zdoc-images.s3.us-west-2.amazonaws.com/remove-region-dialog-with-the-region-selector-and-the-remove-button.png "Remove Region dialog with the region selector and the Remove button")

    1. Click on **Remove**.

    </Procedures>

## Upgrade a project\{#upgrade-a-project}

To unlock for advanced features, you can upgrade the plan of your existing projects.

Upgrading the project will also upgrade all clusters in the project.

If you need to upgrade a project to the **Business Critical** or **BYOC** plan, please [contact us](http://support.zilliz.com).

- **Via RESTful API**

    The following demo shows how to upgrade the plan of a project from Standard to Enterprise. For details, see [Upgrade Project](/reference/restful/upgrade-project-v2).

    ```bash
    export TOKEN="YOUR_API_KEY"
    export projectId="proj-xx"

    curl --request PATCH \
    --url "${BASE_URL}/v2/projects/${projectId}/plan" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Content-Type: application/json" \
    -d '{
        "plan": "Enterprise"
    }'
    ```

    The following is an example output.

    ```bash
    {
        "code": 0,
        "data": {
            "projectId": "proj-x"
        }
    }
    ```

- **Via web console**

    The following demo shows how to upgrade the plan of a project from **Standard** to **Enterprise**.

    <Supademo id="cmur1bl9j0u2iqm0p6hr5sr2h" title=""  />

    <Procedures>

    1. Navigate to your target project.

    1. Click on the project selector on the top.

    1. Click on **Upgrade Project**.

    1. Select the plan and click on **Upgrade**.

    </Procedures>


## View all projects\{#view-all-projects}

You can view the list of all projects in your permission scope in the organization.

- **Via RESTful API**

    The following example shows how to list all projects in the current organization. For details, see [List Projects](/reference/restful/list-projects-v2).

    ```bash
    export TOKEN="YOUR_API_KEY"

    curl --request GET \
    --url "${BASE_URL}/v2/projects" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Accept: application/json" \
    --header "Content-Type: application/json"
    ```

    The following is an example output.

    ```bash
    {
        "code": 0,
        "data": [
            {
                "projectName": "Default Project",
                "projectId": "proj-xxxxxxxxxxxxxxxxxxxxxxx",
                "regionIds": [
                    "aws-us-east-1"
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

- **Via web console**

    ![Projects page with each project's plan, regions, and cluster count](https://zdoc-images.s3.us-west-2.amazonaws.com/projects-page-with-each-projects-plan-regions-and-cluster-count.png "Projects page with each project's plan, regions, and cluster count")

    <Procedures>

    1. In the left navigation pane, click on **Projects**.

    1. View the list of all projects.

    </Procedures>

## View project details\{#view-project-details}

You can also check the details of a certain project.

- **Via RESTful API**

    The following example describes the project `proj-xxxxxxxxxxxxxxx`. For details, see [Describe Project](/reference/restful/describe-project-v2).

    ```bash
    export TOKEN="YOUR_API_KEY"
    export projectId="proj-xx"

    curl --request GET \
    --url "${BASE_URL}/v2/projects/${projectId}" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Content-Type: application/json"
    ```

    The following is an example output

    ```json
    {
        "code": 0,
        "data": {
            "projectId": "proj-x",
            "projectName": "My Project",
            "regionIds": [
                "aws-us-east-1"
            ],
            "instanceCount": 2,
            "createTime": "2023-08-16T07:34:06Z",
            "plan": "Enterprise",
            "orgType": "SAAS",
            "description": "A project for organizing clusters and resources."
        }
    }
    ```

- **Via web console**

    You can check the project name, plan, creation time, and the number of clusters within the project on the **Projects** page. You can further click on a certain project to view its clusters.

    ![Serving Clusters page of a project with its cluster list](https://zdoc-images.s3.us-west-2.amazonaws.com/serving-clusters-page-of-a-project-with-its-cluster-list.png "Serving Clusters page of a project with its cluster list")

## Edit project details\{#edit-project-details}

To rename a project or edit the description of a project, you must be an [Organization Owner](./manage-platform-roles#predefined-organization-roles). You can edit project details via the web console.

<Supademo id="cmhiwa69y5zk2fatiw4ou24k6" title=""  />

<Procedures>

1. Find your target project.

1. Click on **...** in the **Actions** column.

1. Select **Edit Details**.

1. Enter the new name or description for the project.

1. Click on **Save**.

</Procedures>

## Delete a project\{#delete-a-project}

To delete a project, you must be an [Organization Owner](./manage-platform-roles#predefined-organization-roles).


Before you delete a project, you must drop all [clusters](./manage-cluster#drop) and [volumes](./managed-volume) within the project.



Once a project is deleted, all its associated data and resources will be irreversibly cleaned as well.

You can delete a project via the web console.

<Supademo id="cmhiwf80b5zoufatic4p14w7m" title=""  />

<Procedures>

1. Find your target project.

1. Click on **...** in the **Actions** column.

1. Select **Delete**.

1. Enter the project name to confirm.

1. Click on **Delete**.

</Procedures>

## FAQ\{#faq}

**Can I downgrade my project plan?**

Direct plan downgrades are not supported. To switch to a lower plan, create a new project on the desired plan and [migrate](./offline-migration) your data to it.
