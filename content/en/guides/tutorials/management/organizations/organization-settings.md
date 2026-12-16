---
title: "Manage Organization Settings | Cloud"
slug: /organization-settings
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "If you are an Organization Owner, you have the privileges to manage the organization settings. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-organization-settings
sidebar_label: "Organization Settings"
sidebar_position: 10
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/organization-settings/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# Manage Organization Settings

If you are an Organization Owner, you have the privileges to manage the organization settings.

This guide will walk you through the steps of managing organization settings.

## View organizations\{#view-organizations}

Once you sign up for Zilliz Cloud, a default organization will be created for you. While you cannot create new organizations, you can join other user's organizations by invitation.

After logging into the [Zilliz Cloud console](https://cloud.zilliz.com/login), you'll land on the page listing the organizations you're part of. You can check out and enter these organizations.

For a quick view of all the organizations you've joined, just click **All Organizations** in the top left corner.

![All Organizations lists every organization you belong to with your role in each one.](https://zdoc-images.s3.us-west-2.amazonaws.com/all-organizations-lists-every-organization-you-belong-to-with-your-role-in-each-one.png "All Organizations lists every organization you belong to with your role in each one.")

## Create an organization\{#create-an-organization}

If you need multiple organizations, please [submit a support ticket](http://support.zilliz.com) so that we can enable the multi-organization feature for you. Once the feature is enabled, you can create new organizations on your own.

![The All Organizations page lists every organization you belong to, including newly created ones.](https://zdoc-images.s3.us-west-2.amazonaws.com/the-all-organizations-page-lists-every-organization-you-belong-to-including-newly-created-ones.png "The All Organizations page lists every organization you belong to, including newly created ones.")

<Procedures>

1. Navigate to the organization list.

1. Click **+ Organization**.

1. Enter the organization name and click **Create**.

    ![The Create Organization dialog takes a display name and adds the new organization to your list.](https://zdoc-images.s3.us-west-2.amazonaws.com/the-create-organization-dialog-takes-a-display-name-and-adds-the-new-organization-to-your-list.png "The Create Organization dialog takes a display name and adds the new organization to your list.")

</Procedures>

## Rename an organization\{#rename-an-organization}

To rename an organization, you must be an [Organization Owner](./manage-platform-roles#predefined-organization-roles).


You can rename an organization in either of the following ways:

- Rename an organization on the organization list page:

    ![An organization card menu offers Rename and Leave directly from the organization list.](https://zdoc-images.s3.us-west-2.amazonaws.com/an-organization-card-menu-offers-rename-and-leave-directly-from-the-organization-list.png "An organization card menu offers Rename and Leave directly from the organization list.")

    <Procedures>

    1. Navigate to the organization list page.

    1. Click on the **...** button of your target organization.

    1. Click **Rename**.

    </Procedures>

- Enter an organization and rename it on the **System Settings** page:

    ![Organization Information card on the Settings page](https://zdoc-images.s3.us-west-2.amazonaws.com/organization-information-card-on-the-settings-page.png "Organization Information card on the Settings page")

    <Procedures>

    1. Navigate to the **Organization Settings** page.

    1. In the **Organization Information** area, click **Edit**.

    1. Rename the organization and click **Save**.

        ![Rename Organization dialog with the organization name](https://zdoc-images.s3.us-west-2.amazonaws.com/rename-organization-dialog-with-the-organization-name.png "Rename Organization dialog with the organization name")

    </Procedures>



## Manage timezone\{#manage-timezone}

The system time zone is set to where your first login occurs and applies to all time strings displayed on Zilliz Cloud.

To view the current time zone, you can either be an Organization Owner or an Organization Member. For details on roles in an organization, refer to [Manage Platform Roles](./manage-platform-roles).


![System Time Zone card with the current time zone](https://zdoc-images.s3.us-west-2.amazonaws.com/system-time-zone-card-with-the-current-time-zone.png "System Time Zone card with the current time zone")

<Procedures>

1. Navigate to the **Organizations Settings** page.

1. In the **System Time Zone** area, click **Edit**.

1. Select your preferred system time zone and click **Save**.

    ![Edit System Time Zone dialog with the time zone selector](https://zdoc-images.s3.us-west-2.amazonaws.com/edit-system-time-zone-dialog-with-the-time-zone-selector.png "Edit System Time Zone dialog with the time zone selector")

</Procedures>



To modify the system time zone, you must be an [Organization Owner](./manage-platform-roles#predefined-organization-roles). Click **Edit** to open the **Time Zone Settings** dialog box, and select a time zone from the drop-down list. You can also enter the name of a time zone to quickly filter the desired time zone.

## Set up preferred maintenance window\{#set-up-preferred-maintenance-window}

A preferred maintenance window is a **4-hour** period during which Zilliz Cloud automatically performs scheduled maintenance—such as upgrading the Milvus version of your Dedicated clusters.

Setting a preferred window helps you schedule maintenance outside peak traffic hours and minimize impact on your workloads.

By default, the window is set to **2:00 AM–6:00 AM**. You can update it based on your needs.

The following demo shows how to edit the preferred maintenance window.

<Supademo id="cmn4bhv4l0ps5z3qmdcrmuij7" title=""  />

<Procedures>

1. Navigate to the **Organizations Settings** page.

1. In the **Preferred Maintenance Window** area, click **Edit**.

1. Select your preferred maintenance window and click **Save**.

</Procedures>

<Admonition type="info" title="Note">

If maintenance runs past your preferred window, it will continue until completion.

</Admonition>

7 days before scheduled maintenance, you will see a notification on the **Cluster Overview** page in the web console.

![A scheduled-maintenance banner on the cluster Overview offers upgrade now, defer seven days, or no action.](https://zdoc-images.s3.us-west-2.amazonaws.com/a-scheduled-maintenance-banner-on-the-cluster-overview-offers-upgrade-now-defer-seven-days-or-no-action.png "A scheduled-maintenance banner on the cluster Overview offers upgrade now, defer seven days, or no action.")

- For **Organization Owners** and **Project Admins**, you can choose to:

    - Upgrade the cluster to the latest Milvus version immediately.

    - Defer the maintenance for 7 days. You can only defer once.

    - Take no action and let maintenance run as scheduled.

- For **Organization Members**, please check your [SDK compatibility](./install-sdks#sdk-compatibility).

## Delete organization\{#delete-organization}

Before you start, make sure the following conditions are met:

- All clusters in the current organization are [deleted](./manage-cluster).


- All volumes in the current organization are [deleted](./managed-volume).

- All organization [bills](./payment-billing) are paid.


- You are granted the [Organization Owner](./manage-platform-roles#predefined-organization-roles) role in the target organization.

- All remaining advance pay funds need to be refunded.


- Third-party marketplace subscriptions, such as those on [AWS Marketplace](./subscribe-on-aws-marketplace), [GCP Marketplace](./subscribe-on-gcp-marketplace), or [Azure Marketplace](./subscribe-on-azure-marketplace), need to be canceled.


To delete an organization:

<Procedures>

1. Log in to the [Zilliz Cloud console](https://cloud.zilliz.com/login).

1. Enter the organization that you want to delete.

1. In the left-side navigation pane, click **Settings**.

1. On the **System Settings** page, find the **Delete Organization** area and click the button.

    ![Deleting an organization requires typing its exact name in the confirmation dialog.](https://zdoc-images.s3.us-west-2.amazonaws.com/deleting-an-organization-requires-typing-its-exact-name-in-the-confirmation-dialog.png "Deleting an organization requires typing its exact name in the confirmation dialog.")

1. Follow the instructions in the pop-up window and click the button to complete deleting the organization.

</Procedures>

<Admonition type="danger" title="Danger">

The action of deleting an organization cannot be undone. Please take extra caution with this action.

</Admonition>


![The Delete Organization section removes an organization after all prerequisites are met.](https://zdoc-images.s3.us-west-2.amazonaws.com/the-delete-organization-section-removes-an-organization-after-all-prerequisites-are-met.png "The Delete Organization section removes an organization after all prerequisites are met.")



<Procedures>

1. Navigate to the **Organization Settings** page.

1. Click **Delete Organization**.

</Procedures>
