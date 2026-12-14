---
title: "邮箱账号 | Cloud"
slug: /email-accounts
sidebar_label: "邮箱账号"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "在 Zilliz Cloud 注册账户后，您可对账户信息进行管理。您可以编辑账号设置以及删除账号。 | Cloud"
type: origin
token: zh-email-accounts
sidebar_position: 106
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/email-accounts/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# 邮箱账号

在 Zilliz Cloud 注册账户后，您可对账户信息进行管理。您可以编辑账号设置以及删除账号。

## 控制台会话\{#console-session}

登录 Zilliz Cloud 控制台后，只要您继续在控制台上进行操作，登录会话将保持活跃状态。如果 6 小时内无任何操作，会话将过期，您必须重新登录。

此闲置超时规则仅适用于您的 Zilliz Cloud 控制台会话。它不会影响 API 密钥、集群凭据或与您的 Zilliz Cloud 集群之间的现有连接。

## 编辑账号个人信息\{#modify-your-account-information}

1. 点击界面右上角人像图标，并选择**账号设置**。

1. 您可以编辑以下个人信息：

    - 姓名

    - 公司

![edit-account-settings](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/edit-account-settings.png "edit-account-settings")

## 修改账号邮箱地址\{#update-account-email-address}

![update_email_address_cn](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/updateemailaddresscn.png "update_email_address_cn")

<Procedures>

1. 进入 **账号设置**，点击 **邮箱地址** 旁的 **修改**。

1. 输入手机号收到的验证码，点击 **确认**，完成身份验证。如无法接收短信验证码，点击 **使用邮箱验证身份**，通过邮箱完成验证。

1. 输入新邮箱地址及该邮箱收到的验证码，完成新邮箱验证和邮箱地址修改。

</Procedures>

<Admonition type="info" title="说明">

修改账号邮箱地址不会影响账单信息和告警接收人。如有需要请自行进行手动更新。

</Admonition>

## 修改手机号码\{#update-mobile-phone-number}

![update_mobile_phone_number_cn](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/updatemobilephonenumbercn.png "update_mobile_phone_number_cn")

<Procedures>

1. 进入 **账号设置**，点击 **手机号码** 旁的 **修改**。

1. 输入当前手机号收到的验证码，点击 **确认**，完成身份验证。如无法接收短信验证码，点击 **使用邮箱验证身份**，通过邮箱完成验证。

1. 输入新手机号码及该手机号收到的验证码，完成新手机号验证和手机号码修改。

</Procedures>

<Admonition type="info" title="说明">

修改完成后，旧手机号可用于注册新账号。

</Admonition>

## 更改密码\{#change-account-password}

![change_password_cn](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/changepasswordcn.png "change_password_cn")

<Procedures>

1. 进入 **账号设置**，点击 **密码** 旁的 **更改密码**。

1. 在弹出的对话框中，输入当前密码、新密码，并再次输入新密码进行确认。

    您的密码必须符合以下要求：

    - 长度为 8 至 128 个字符

    - 包含大写字母（A–Z）、小写字母（a–z）和数字（0–9）

    - 至少包含一个特殊字符（如 !@#&#36;%^&&ast;）

1. 点击 **重置**，完成密码修改。

</Procedures>

## 开启或关闭 MFA\{#enable-and-disable-mfa}

更多详情，请见[管理 MFA](./multi-factor-auth)。

## 关闭账号\{#delete-your-account}

<Admonition type="warning" title="警告">

账号关闭后 30 天内，您将无法登录或注册 Zilliz Cloud。如需重开账号，请[提交工单](https://support.zilliz.com.cn/hc/zh-cn/signin)。账号关闭账号 30 天后，所有账号数据将被清空。

</Admonition>

### 前提条件\{#before-you-start}

- 如果您是项目唯一的项目管理员且项目含有集群，请先[删除项目集群](./manage-cluster#drop-cluster)。

- 如果您是组织唯一的组织管理员，请先[删除组织](./organization-settings#delete-organization)。

### 操作步骤\{#procedures}

1. 点击界面右上角人像图标，并选择**账号设置**。

1. 在账号设置弹窗中，点击底部**删除账号**按钮。

1. 提交反馈并点击**继续**按钮。

1. 在**删除账号**弹窗中，再次输入您的账号。点击获取验证码，并输入发送至您邮箱中的验证码。阅读注意事项后并勾选。点击**下一步。**

1. 账号成功删除后，您将收到邮件提醒。

<Admonition type="warning" title="警告">

删除账号的操作不可逆，请谨慎操作！

</Admonition>

![delete-account-cn](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/delete-account-cn.png "delete-account-cn")

## 相关文档\{#related-topics}

- [管理组织设置](./organization-settings)

- [查看事件](./view-activities)
