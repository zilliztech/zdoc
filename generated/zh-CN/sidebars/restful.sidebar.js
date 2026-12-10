module.exports = [
  {
    "type": "doc",
    "id": "api/restful/restful/restful",
    "label": "RESTful API 参考"
  },
  {
    "type": "category",
    "label": "V2",
    "key": "category:v2",
    "items": [
      {
        "type": "category",
        "label": "Control Plane (V2)",
        "key": "category:v2/control-plane-v2",
        "items": [
          {
            "type": "category",
            "label": "Import Operations (V2)",
            "key": "category:v2/control-plane-v2/import-operations-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/import-operations-v2/create-import-jobs-v2",
                "label": "创建导入任务 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/import-operations-v2/create-import-jobs-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/import-operations-v2/list-import-jobs-v2",
                "label": "查看导入任务列表 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/import-operations-v2/list-import-jobs-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/import-operations-v2/get-import-job-progress-v2",
                "label": "获取导入任务进度 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/import-operations-v2/get-import-job-progress-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Cloud Meta (V2)",
            "key": "category:v2/control-plane-v2/cloud-meta-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cloud-meta-v2/list-cloud-providers-v2",
                "label": "查看云服务提供商 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cloud-meta-v2/list-cloud-providers-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cloud-meta-v2/list-cloud-regions-v2",
                "label": "查看云服务区域 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cloud-meta-v2/list-cloud-regions-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Extract, Load & Transform (V2)",
            "key": "category:v2/control-plane-v2/extract-load-and-transform-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/extract-load-and-transform-v2/merge-data-v2",
                "label": "合并数据 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/extract-load-and-transform-v2/merge-data-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Volume Operations (V2)",
            "key": "category:v2/control-plane-v2/volume-operations-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/volume-operations-v2/list-volumes-v2",
                "label": "查看 Volume 列表 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/volume-operations-v2/list-volumes-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/volume-operations-v2/create-volume-v2",
                "label": "创建 Volume (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/volume-operations-v2/create-volume-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/volume-operations-v2/describe-volume-v2",
                "label": "查看 Volume 详情 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/volume-operations-v2/describe-volume-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/volume-operations-v2/delete-volume-v2",
                "label": "删除 Volume (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/volume-operations-v2/delete-volume-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/volume-operations-v2/update-volume-v2",
                "label": "更新 Volume (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/volume-operations-v2/update-volume-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/volume-operations-v2/list-volume-files-v2",
                "label": "列出 Volume 文件 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/volume-operations-v2/list-volume-files-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/volume-operations-v2/delete-volume-files-v2",
                "label": "删除 Volume 文件 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/volume-operations-v2/delete-volume-files-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/volume-operations-v2/apply-for-volume-upload-credentials-v2",
                "label": "申请 Volume 上传凭证 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/volume-operations-v2/apply-for-volume-upload-credentials-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/volume-operations-v2/presign-a-volume-file-for-download-v2",
                "label": "获取 Volume 文件下载签名 URL (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/volume-operations-v2/presign-a-volume-file-for-download-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Project Operations (V2)",
            "key": "category:v2/control-plane-v2/project-operations-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/project-operations-v2/list-projects-v2",
                "label": "查看项目列表 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/project-operations-v2/list-projects-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/project-operations-v2/create-project-v2",
                "label": "创建项目 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/project-operations-v2/create-project-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/project-operations-v2/update-project-v2",
                "label": "更新项目 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/project-operations-v2/update-project-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/project-operations-v2/describe-project-v2",
                "label": "查看项目详情 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/project-operations-v2/describe-project-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/project-operations-v2/delete-project-v2",
                "label": "删除项目 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/project-operations-v2/delete-project-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/project-operations-v2/add-project-region-v2",
                "label": "添加项目地域 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/project-operations-v2/add-project-region-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/project-operations-v2/remove-project-region-v2",
                "label": "移除项目地域 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/project-operations-v2/remove-project-region-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Cluster Operations (V2)",
            "key": "category:v2/control-plane-v2/cluster-operations-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cluster-operations-v2/list-clusters-v2",
                "label": "查看集群列表 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cluster-operations-v2/list-clusters-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cluster-operations-v2/create-dedicated-cluster-v2",
                "label": "创建 Dedicated 集群 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cluster-operations-v2/create-dedicated-cluster-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cluster-operations-v2/create-free-cluster-v2",
                "label": "创建 Free 集群 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cluster-operations-v2/create-free-cluster-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cluster-operations-v2/create-serverless-cluster-v2",
                "label": "创建 Serverless 集群 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cluster-operations-v2/create-serverless-cluster-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cluster-operations-v2/describe-cluster-v2",
                "label": "查看集群详情 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cluster-operations-v2/describe-cluster-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cluster-operations-v2/update-dedicated-cluster-v2",
                "label": "更新 Dedicated 集群 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cluster-operations-v2/update-dedicated-cluster-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cluster-operations-v2/drop-cluster-v2",
                "label": "删除集群 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cluster-operations-v2/drop-cluster-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cluster-operations-v2/modify-cluster-v2",
                "label": "修改集群配置 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cluster-operations-v2/modify-cluster-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cluster-operations-v2/modify-cluster-replica-v2",
                "label": "修改集群副本数量 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cluster-operations-v2/modify-cluster-replica-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cluster-operations-v2/resume-cluster-v2",
                "label": "恢复集群 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cluster-operations-v2/resume-cluster-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cluster-operations-v2/suspend-cluster-v2",
                "label": "挂起集群 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cluster-operations-v2/suspend-cluster-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cluster-operations-v2/get-cluster-labels-v2",
                "label": "获取集群标签 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cluster-operations-v2/get-cluster-labels-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cluster-operations-v2/replace-cluster-labels-v2",
                "label": "替换集群标签 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cluster-operations-v2/replace-cluster-labels-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cluster-operations-v2/modify-cluster-properties-v2",
                "label": "修改集群属性 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cluster-operations-v2/modify-cluster-properties-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cluster-operations-v2/update-on-demand-cluster-info-v2",
                "label": "更新按需集群信息 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cluster-operations-v2/update-on-demand-cluster-info-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cluster-operations-v2/list-cluster-version-options-v2",
                "label": "查询可选集群版本 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cluster-operations-v2/list-cluster-version-options-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Cloud Migration (V2)",
            "key": "category:v2/control-plane-v2/cloud-migration-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cloud-migration-v2/migrate-from-remote-v2",
                "label": "从远端迁移 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cloud-migration-v2/migrate-from-remote-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cloud-migration-v2/migrate-to-existing-cluster-v2",
                "label": "迁移数据至现有集群 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cloud-migration-v2/migrate-to-existing-cluster-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cloud-migration-v2/migrate-to-new-dedicated-cluster-v2",
                "label": "迁移数据至新集群 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cloud-migration-v2/migrate-to-new-dedicated-cluster-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Backup & Restore (V2)",
            "key": "category:v2/control-plane-v2/backup-and-restore-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/backup-and-restore-v2/list-backups-v2",
                "label": "查看备份列表 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/backup-and-restore-v2/list-backups-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/backup-and-restore-v2/describe-backup-v2",
                "label": "查看备份详情 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/backup-and-restore-v2/describe-backup-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/backup-and-restore-v2/delete-backup-v2",
                "label": "删除备份 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/backup-and-restore-v2/delete-backup-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/backup-and-restore-v2/export-backup-files-v2",
                "label": "导出备份文件 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/backup-and-restore-v2/export-backup-files-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/backup-and-restore-v2/create-backup-v2",
                "label": "创建备份 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/backup-and-restore-v2/create-backup-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/backup-and-restore-v2/get-backup-policy-v2",
                "label": "获取备份策略 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/backup-and-restore-v2/get-backup-policy-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/backup-and-restore-v2/set-backup-policy-v2",
                "label": "创建备份策略 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/backup-and-restore-v2/set-backup-policy-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/backup-and-restore-v2/restore-cluster-backup-v2",
                "label": "恢复集群备份 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/backup-and-restore-v2/restore-cluster-backup-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/backup-and-restore-v2/restore-collection-backup-v2",
                "label": "恢复 Collection 备份 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/backup-and-restore-v2/restore-collection-backup-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Metrics & Alerts (V2)",
            "key": "category:v2/control-plane-v2/metrics-and-alerts-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/metrics-and-alerts-v2/list-alert-rules-v2",
                "label": "查看告警规则列表 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/metrics-and-alerts-v2/list-alert-rules-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/metrics-and-alerts-v2/create-alert-rule-v2",
                "label": "创建告警规则 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/metrics-and-alerts-v2/create-alert-rule-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/metrics-and-alerts-v2/update-alert-rule-v2",
                "label": "更新告警规则 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/metrics-and-alerts-v2/update-alert-rule-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/metrics-and-alerts-v2/delete-alert-rule-v2",
                "label": "删除告警规则 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/metrics-and-alerts-v2/delete-alert-rule-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/metrics-and-alerts-v2/query-cluster-metrics-v2",
                "label": "查询集群指标 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/metrics-and-alerts-v2/query-cluster-metrics-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/metrics-and-alerts-v2/export-cluster-metrics-v2",
                "label": "导出集群指标 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/metrics-and-alerts-v2/export-cluster-metrics-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Cloud Job (V2)",
            "key": "category:v2/control-plane-v2/cloud-job-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cloud-job-v2/describe-job-v2",
                "label": "查看任务详情 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cloud-job-v2/describe-job-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Invoices (V2)",
            "key": "category:v2/control-plane-v2/invoices-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/invoices-v2/list-invoices-v2",
                "label": "查看发票列表 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/invoices-v2/list-invoices-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/invoices-v2/describe-invoice-v2",
                "label": "查看发票详情 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/invoices-v2/describe-invoice-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/invoices-v2/download-invoice-pdf-v2",
                "label": "下载发票 PDF (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/invoices-v2/download-invoice-pdf-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Usage (V2)",
            "key": "category:v2/control-plane-v2/usage-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/usage-v2/query-daily-usage-v2",
                "label": "查询日用量 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/usage-v2/query-daily-usage-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Global Clusters (V2)",
            "key": "category:v2/control-plane-v2/global-clusters-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/global-clusters-v2/list-available-global-cluster-regions-v2",
                "label": "列出可用全球集群地域 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/global-clusters-v2/list-available-global-cluster-regions-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/global-clusters-v2/list-global-clusters-v2",
                "label": "列出全球集群 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/global-clusters-v2/list-global-clusters-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/global-clusters-v2/create-global-cluster-v2",
                "label": "创建全球集群 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/global-clusters-v2/create-global-cluster-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/global-clusters-v2/describe-global-cluster-v2",
                "label": "查看全球集群 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/global-clusters-v2/describe-global-cluster-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/global-clusters-v2/get-global-cluster-replication-lag-v2",
                "label": "获取全球集群复制延迟 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/global-clusters-v2/get-global-cluster-replication-lag-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/global-clusters-v2/add-secondary-clusters-v2",
                "label": "添加从集群 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/global-clusters-v2/add-secondary-clusters-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/global-clusters-v2/delete-global-member-cluster-v2",
                "label": "删除全球集群成员集群 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/global-clusters-v2/delete-global-member-cluster-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/global-clusters-v2/switchover-global-cluster-v2",
                "label": "切换全球集群 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/global-clusters-v2/switchover-global-cluster-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/global-clusters-v2/failover-global-cluster-v2",
                "label": "故障转移全球集群 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/global-clusters-v2/failover-global-cluster-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/global-clusters-v2/modify-global-cluster-cu-v2",
                "label": "修改全球集群 CU (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/global-clusters-v2/modify-global-cluster-cu-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/global-clusters-v2/remove-global-endpoint-v2",
                "label": "移除全球端点 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/global-clusters-v2/remove-global-endpoint-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/global-clusters-v2/convert-cluster-to-global-cluster-v2",
                "label": "转换集群为全球集群 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/global-clusters-v2/convert-cluster-to-global-cluster-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Storage Integration Operations (V2)",
            "key": "category:v2/control-plane-v2/storage-integration-operations-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/storage-integration-operations-v2/list-storage-integrations-v2",
                "label": "列出 Storage Integration (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/storage-integration-operations-v2/list-storage-integrations-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/storage-integration-operations-v2/create-storage-integration-v2",
                "label": "创建 Storage Integration (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/storage-integration-operations-v2/create-storage-integration-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/storage-integration-operations-v2/describe-storage-integration-v2",
                "label": "查看 Storage Integration (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/storage-integration-operations-v2/describe-storage-integration-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/storage-integration-operations-v2/delete-storage-integration-v2",
                "label": "删除 Storage Integration (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/storage-integration-operations-v2/delete-storage-integration-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/storage-integration-operations-v2/validate-storage-integration-v2",
                "label": "校验 Storage Integration (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/storage-integration-operations-v2/validate-storage-integration-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/storage-integration-operations-v2/generate-storage-integration-authorization-materials-v2",
                "label": "生成 Storage Integration 授权材料 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/storage-integration-operations-v2/generate-storage-integration-authorization-materials-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Batch Job (V2)",
            "key": "category:v2/control-plane-v2/batch-job-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/batch-job-v2/list-batch-jobs-v2",
                "label": "列出批量任务 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/batch-job-v2/list-batch-jobs-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/batch-job-v2/describe-batch-job-v2",
                "label": "查看批量任务详情 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/batch-job-v2/describe-batch-job-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/batch-job-v2/cancel-batch-job-v2",
                "label": "取消批量任务 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/batch-job-v2/cancel-batch-job-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/batch-job-v2/create-pk-deduplication-job-v2",
                "label": "创建主键去重任务 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/batch-job-v2/create-pk-deduplication-job-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/batch-job-v2/create-vector-deduplication-job-v2",
                "label": "创建向量去重任务 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/batch-job-v2/create-vector-deduplication-job-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/batch-job-v2/create-k-means-job-v2",
                "label": "创建 K-means 任务 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/batch-job-v2/create-k-means-job-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/batch-job-v2/create-anomaly-detection-job-v2",
                "label": "创建异常检测任务 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/batch-job-v2/create-anomaly-detection-job-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/batch-job-v2/create-backfill-job-v2",
                "label": "创建回填任务 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/batch-job-v2/create-backfill-job-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/batch-job-v2/create-backfill-precheck-job-v2",
                "label": "创建回填预检任务 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/batch-job-v2/create-backfill-precheck-job-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/batch-job-v2/get-spark-job-logs-v2",
                "label": "查看 Spark 任务日志 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/batch-job-v2/get-spark-job-logs-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/batch-job-v2/create-exact-search-job-v2",
                "label": "创建批量精确搜索任务 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/batch-job-v2/create-exact-search-job-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/batch-job-v2/create-pyspark-job-v2",
                "label": "提交 PySpark 任务 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/batch-job-v2/create-pyspark-job-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Cloud Access Control Operations (V2)",
            "key": "category:v2/control-plane-v2/cloud-access-control-operations-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cloud-access-control-operations-v2/list-cloud-roles-v2",
                "label": "列出 Cloud 角色 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cloud-access-control-operations-v2/list-cloud-roles-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cloud-access-control-operations-v2/create-cloud-role-v2",
                "label": "创建 Cloud 角色 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cloud-access-control-operations-v2/create-cloud-role-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cloud-access-control-operations-v2/describe-cloud-role-v2",
                "label": "查看 Cloud 角色 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cloud-access-control-operations-v2/describe-cloud-role-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cloud-access-control-operations-v2/update-cloud-role-v2",
                "label": "更新 Cloud 角色 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cloud-access-control-operations-v2/update-cloud-role-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cloud-access-control-operations-v2/delete-cloud-role-v2",
                "label": "删除 Cloud 角色 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cloud-access-control-operations-v2/delete-cloud-role-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cloud-access-control-operations-v2/list-cloud-role-principals-v2",
                "label": "列出 Cloud 角色主体 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cloud-access-control-operations-v2/list-cloud-role-principals-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cloud-access-control-operations-v2/resolve-member-v2",
                "label": "解析成员 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cloud-access-control-operations-v2/resolve-member-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cloud-access-control-operations-v2/list-member-roles-v2",
                "label": "查看成员角色 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cloud-access-control-operations-v2/list-member-roles-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cloud-access-control-operations-v2/grant-role-to-member-v2",
                "label": "向成员授予角色 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cloud-access-control-operations-v2/grant-role-to-member-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cloud-access-control-operations-v2/revoke-role-from-member-v2",
                "label": "移除成员角色 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cloud-access-control-operations-v2/revoke-role-from-member-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Cloud API Key Operations (V2)",
            "key": "category:v2/control-plane-v2/cloud-api-key-operations-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cloud-api-key-operations-v2/create-api-key-v2",
                "label": "创建 API Key (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cloud-api-key-operations-v2/create-api-key-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cloud-api-key-operations-v2/describe-api-key-v2",
                "label": "查看 API Key 详情 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cloud-api-key-operations-v2/describe-api-key-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cloud-api-key-operations-v2/update-api-key-v2",
                "label": "更新 API Key (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cloud-api-key-operations-v2/update-api-key-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/cloud-api-key-operations-v2/delete-api-key-v2",
                "label": "删除 API Key (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/cloud-api-key-operations-v2/delete-api-key-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Private Endpoint Operations (V2)",
            "key": "category:v2/control-plane-v2/private-endpoint-operations-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/private-endpoint-operations-v2/list-private-endpoint-services-v2",
                "label": "列出 Private Endpoint 服务 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/private-endpoint-operations-v2/list-private-endpoint-services-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/private-endpoint-operations-v2/list-private-endpoints-v2",
                "label": "列出 Private Endpoint (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/private-endpoint-operations-v2/list-private-endpoints-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/private-endpoint-operations-v2/create-private-endpoint-v2",
                "label": "创建 Private Endpoint (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/private-endpoint-operations-v2/create-private-endpoint-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/private-endpoint-operations-v2/delete-private-endpoint-v2",
                "label": "删除 Private Endpoint (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/private-endpoint-operations-v2/delete-private-endpoint-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/private-endpoint-operations-v2/add-private-endpoint-whitelist-entry-v2",
                "label": "添加 Private Endpoint 白名单条目 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/private-endpoint-operations-v2/add-private-endpoint-whitelist-entry-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Service Accounts (V2)",
            "key": "category:v2/control-plane-v2/service-accounts-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/service-accounts-v2/replace-service-account-access-v2",
                "label": "完整替换 Service Account 授权 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/service-accounts-v2/replace-service-account-access-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/service-accounts-v2/list-service-accounts-v2",
                "label": "列出 Service Account (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/service-accounts-v2/list-service-accounts-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/service-accounts-v2/create-service-account-v2",
                "label": "创建 Service Account (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/service-accounts-v2/create-service-account-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/service-accounts-v2/assign-service-account-to-project-v2",
                "label": "将 Service Account assign 至项目 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/service-accounts-v2/assign-service-account-to-project-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/service-accounts-v2/unassign-service-account-from-project-v2",
                "label": "从项目 unassign Service Account (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/service-accounts-v2/unassign-service-account-from-project-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/service-accounts-v2/update-service-account-project-roles-v2",
                "label": "更新 Service Account 项目角色 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/service-accounts-v2/update-service-account-project-roles-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/service-accounts-v2/list-service-account-api-keys-v2",
                "label": "列出 Service Account API Key (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/service-accounts-v2/list-service-account-api-keys-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/service-accounts-v2/create-service-account-api-key-v2",
                "label": "创建 Service Account API Key (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/service-accounts-v2/create-service-account-api-key-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/service-accounts-v2/create-project-service-account-v2",
                "label": "创建项目 Service Account (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/service-accounts-v2/create-project-service-account-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/service-accounts-v2/get-service-account-v2",
                "label": "查询 Service Account (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/service-accounts-v2/get-service-account-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/service-accounts-v2/delete-service-account-v2",
                "label": "删除 Service Account (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/service-accounts-v2/delete-service-account-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/service-accounts-v2/update-service-account-v2",
                "label": "更新 Service Account (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/service-accounts-v2/update-service-account-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/service-accounts-v2/get-service-account-api-key-v2",
                "label": "查询 Service Account API Key (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/service-accounts-v2/get-service-account-api-key-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/service-accounts-v2/delete-service-account-api-key-v2",
                "label": "删除 Service Account API Key (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/service-accounts-v2/delete-service-account-api-key-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/service-accounts-v2/update-service-account-api-key-v2",
                "label": "更新 Service Account API Key (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/service-accounts-v2/update-service-account-api-key-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Model Integrations (V2)",
            "key": "category:v2/control-plane-v2/model-integrations-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/model-integrations-v2/describe-model-integration-v2",
                "label": "查看模型集成详情 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/model-integrations-v2/describe-model-integration-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/model-integrations-v2/update-model-integration-v2",
                "label": "更新模型集成 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/model-integrations-v2/update-model-integration-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/model-integrations-v2/delete-model-integration-v2",
                "label": "删除模型集成 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/model-integrations-v2/delete-model-integration-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/model-integrations-v2/list-model-integrations-v2",
                "label": "列出模型集成 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/model-integrations-v2/list-model-integrations-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/model-integrations-v2/create-model-integration-v2",
                "label": "创建模型集成 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/model-integrations-v2/create-model-integration-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/model-integrations-v2/validate-model-integration-v2",
                "label": "校验模型集成配置 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/model-integrations-v2/validate-model-integration-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Customer Managed Encryption Key Operations (V2)",
            "key": "category:v2/control-plane-v2/customer-managed-encryption-key-operations-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/customer-managed-encryption-key-operations-v2/list-customer-managed-encryption-keys-v2",
                "label": "列出 Customer Managed Encryption Key (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/customer-managed-encryption-key-operations-v2/list-customer-managed-encryption-keys-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/customer-managed-encryption-key-operations-v2/create-customer-managed-encryption-key-configuration-v2",
                "label": "创建 Customer Managed Encryption Key 配置 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/customer-managed-encryption-key-operations-v2/create-customer-managed-encryption-key-configuration-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/customer-managed-encryption-key-operations-v2/describe-customer-managed-encryption-key-v2",
                "label": "查看 Customer Managed Encryption Key (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/customer-managed-encryption-key-operations-v2/describe-customer-managed-encryption-key-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/customer-managed-encryption-key-operations-v2/delete-customer-managed-encryption-key-configuration-v2",
                "label": "删除 Customer Managed Encryption Key 配置 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/customer-managed-encryption-key-operations-v2/delete-customer-managed-encryption-key-configuration-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/customer-managed-encryption-key-operations-v2/prepare-customer-managed-encryption-key-authorization-materials-v2",
                "label": "生成 Customer Managed Encryption Key 授权材料 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/customer-managed-encryption-key-operations-v2/prepare-customer-managed-encryption-key-authorization-materials-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/control-plane/customer-managed-encryption-key-operations-v2/validate-customer-managed-encryption-key-configuration-v2",
                "label": "校验 Customer Managed Encryption Key 配置 (V2)",
                "key": "doc:api/restful/restful/v2/control-plane/customer-managed-encryption-key-operations-v2/validate-customer-managed-encryption-key-configuration-v2"
              }
            ]
          }
        ]
      },
      {
        "type": "category",
        "label": "Data Plane (V2)",
        "key": "category:v2/data-plane-v2",
        "items": [
          {
            "type": "category",
            "label": "Vector Operations (V2)",
            "key": "category:v2/data-plane-v2/vector-operations-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/vector-operations-v2/delete-v2",
                "label": "删除 Entity (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/vector-operations-v2/delete-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/vector-operations-v2/insert-v2",
                "label": "插入 Entity (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/vector-operations-v2/insert-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/vector-operations-v2/upsert-v2",
                "label": "Upsert (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/vector-operations-v2/upsert-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/vector-operations-v2/query-v2",
                "label": "查询 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/vector-operations-v2/query-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/vector-operations-v2/search-v2",
                "label": "搜索 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/vector-operations-v2/search-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/vector-operations-v2/hybrid-search-v2",
                "label": "Hybrid Search (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/vector-operations-v2/hybrid-search-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/vector-operations-v2/get-v2",
                "label": "获取 Entity (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/vector-operations-v2/get-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Collection Operations (V2)",
            "key": "category:v2/data-plane-v2/collection-operations-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/list-collections-v2",
                "label": "查看 Collection 列表 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/list-collections-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/create-collection-v2",
                "label": "创建 Collection (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/create-collection-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/flush-collection-v2",
                "label": "Flush Collection (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/flush-collection-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/compact-collection-v2",
                "label": "Compact Collection (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/compact-collection-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/get-compaction-state-v2",
                "label": "查看 Compaction 状态 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/get-compaction-state-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/describe-collection-v2",
                "label": "查看 Collection 详情 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/describe-collection-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/drop-collection-v2",
                "label": "删除 Collection (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/drop-collection-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/truncate-collection-v2",
                "label": "清空 Collection (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/truncate-collection-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/has-collection-v2",
                "label": "查看 Collection 是否存在 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/has-collection-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/get-collection-stats-v2",
                "label": "获取 Collection 统计信息 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/get-collection-stats-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/refresh-load-v2",
                "label": "重新加载 Collection (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/refresh-load-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/alter-collection-properties-v2",
                "label": "修改 Collection 属性 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/alter-collection-properties-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/drop-collection-properties-v2",
                "label": "删除 Collection 属性 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/drop-collection-properties-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/add-collection-field-v2",
                "label": "添加 Collection 字段 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/add-collection-field-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/alter-field-properties-v2",
                "label": "修改字段属性 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/alter-field-properties-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/rename-collection-v2",
                "label": "重命名 Collection (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/rename-collection-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/load-collection-v2",
                "label": "加载 Collection (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/load-collection-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/release-collection-v2",
                "label": "释放 Collection (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/release-collection-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/get-collection-load-state-v2",
                "label": "查看 Collection 加载状态 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/get-collection-load-state-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/add-function-to-collection-v2",
                "label": "向 Collection 添加 Function (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/add-function-to-collection-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/alter-function-in-collection-v2",
                "label": "修改 Collection 的 Function (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/alter-function-in-collection-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/drop-function-from-collection-v2",
                "label": "从 Collection 删除 Function (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/drop-function-from-collection-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/run-analyzer-v2",
                "label": "运行分析器 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/run-analyzer-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/refresh-external-collection-v2",
                "label": "刷新外部 Collection (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/refresh-external-collection-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/describe-external-collection-refresh-job-v2",
                "label": "查看外部 Collection 刷新任务 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/describe-external-collection-refresh-job-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/list-external-collection-refresh-jobs-v2",
                "label": "列出外部 Collection 刷新任务 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/list-external-collection-refresh-jobs-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/add-function-field-to-collection-v2",
                "label": "向 Collection 添加 Function Field (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/add-function-field-to-collection-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/drop-function-field-from-collection-v2",
                "label": "从 Collection 删除 Function Field (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/drop-function-field-from-collection-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/drop-collection-field-v2",
                "label": "删除 Collection 字段 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/drop-collection-field-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/collection-operations-v2/add-collection-struct-field-v2",
                "label": "添加 Collection Struct 字段 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/collection-operations-v2/add-collection-struct-field-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Database Operations (V2)",
            "key": "category:v2/data-plane-v2/database-operations-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/database-operations-v2/create-database-v2",
                "label": "创建 Database (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/database-operations-v2/create-database-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/database-operations-v2/list-databases-v2",
                "label": "查看 Database 列表 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/database-operations-v2/list-databases-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/database-operations-v2/describe-database-v2",
                "label": "查看 Database 详情 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/database-operations-v2/describe-database-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/database-operations-v2/alter-database-properties-v2",
                "label": "修改 Database 属性 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/database-operations-v2/alter-database-properties-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/database-operations-v2/drop-database-properties-v2",
                "label": "删除 Database 属性 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/database-operations-v2/drop-database-properties-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/database-operations-v2/drop-database-v2",
                "label": "删除 Database (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/database-operations-v2/drop-database-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/database-operations-v2/alter-database-properties-compatibility-alias-v2",
                "label": "修改数据库属性（兼容别名） (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/database-operations-v2/alter-database-properties-compatibility-alias-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Index Operations (V2)",
            "key": "category:v2/data-plane-v2/index-operations-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/index-operations-v2/create-index-v2",
                "label": "创建索引 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/index-operations-v2/create-index-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/index-operations-v2/describe-index-v2",
                "label": "查看索引详情 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/index-operations-v2/describe-index-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/index-operations-v2/alter-index-properties-v2",
                "label": "修改索引属性 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/index-operations-v2/alter-index-properties-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/index-operations-v2/drop-index-properties-v2",
                "label": "删除索引属性 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/index-operations-v2/drop-index-properties-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/index-operations-v2/drop-index-v2",
                "label": "删除索引 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/index-operations-v2/drop-index-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/index-operations-v2/list-indexes-v2",
                "label": "查看索引列表 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/index-operations-v2/list-indexes-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Partition Operations (V2)",
            "key": "category:v2/data-plane-v2/partition-operations-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/partition-operations-v2/list-partitions-v2",
                "label": "查看 Partition 列表 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/partition-operations-v2/list-partitions-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/partition-operations-v2/create-partition-v2",
                "label": "创建 Partition (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/partition-operations-v2/create-partition-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/partition-operations-v2/load-partitions-v2",
                "label": "加载 Partition (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/partition-operations-v2/load-partitions-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/partition-operations-v2/release-partitions-v2",
                "label": "释放 Partition (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/partition-operations-v2/release-partitions-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/partition-operations-v2/has-partition-v2",
                "label": "查看 Partition 是否存在 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/partition-operations-v2/has-partition-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/partition-operations-v2/get-partition-statistics-v2",
                "label": "查看 Partition 统计信息 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/partition-operations-v2/get-partition-statistics-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/partition-operations-v2/drop-partition-v2",
                "label": "删除 Partition (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/partition-operations-v2/drop-partition-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Cluster Role Operations (V2)",
            "key": "category:v2/data-plane-v2/cluster-role-operations-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/cluster-role-operations-v2/list-roles-v2",
                "label": "查看角色列表 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/cluster-role-operations-v2/list-roles-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/cluster-role-operations-v2/describe-role-v2",
                "label": "查看角色详情 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/cluster-role-operations-v2/describe-role-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/cluster-role-operations-v2/create-role-v2",
                "label": "创建角色 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/cluster-role-operations-v2/create-role-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/cluster-role-operations-v2/grant-object-privilege-to-role-v2",
                "label": "为角色授予对象权限 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/cluster-role-operations-v2/grant-object-privilege-to-role-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/cluster-role-operations-v2/revoke-object-privilege-from-role-v2",
                "label": "撤销角色的对象权限 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/cluster-role-operations-v2/revoke-object-privilege-from-role-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/cluster-role-operations-v2/drop-role-v2",
                "label": "删除角色 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/cluster-role-operations-v2/drop-role-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/cluster-role-operations-v2/grant-privilege-to-role-v2",
                "label": "授予角色权限 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/cluster-role-operations-v2/grant-privilege-to-role-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/cluster-role-operations-v2/revoke-privilege-from-role-v2",
                "label": "撤销角色权限 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/cluster-role-operations-v2/revoke-privilege-from-role-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/cluster-role-operations-v2/alter-role-v2",
                "label": "修改角色 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/cluster-role-operations-v2/alter-role-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Alias Operations (V2)",
            "key": "category:v2/data-plane-v2/alias-operations-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/alias-operations-v2/list-aliases-v2",
                "label": "查看 Alias 列表 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/alias-operations-v2/list-aliases-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/alias-operations-v2/describe-alias-v2",
                "label": "查看 Alias 详情 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/alias-operations-v2/describe-alias-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/alias-operations-v2/alter-alias-v2",
                "label": "修改 Alias (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/alias-operations-v2/alter-alias-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/alias-operations-v2/drop-alias-v2",
                "label": "删除 Alias (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/alias-operations-v2/drop-alias-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/alias-operations-v2/create-alias-v2",
                "label": "创建 Alias (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/alias-operations-v2/create-alias-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Cluster User Operations (V2)",
            "key": "category:v2/data-plane-v2/cluster-user-operations-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/cluster-user-operations-v2/create-user-v2",
                "label": "创建用户 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/cluster-user-operations-v2/create-user-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/cluster-user-operations-v2/describe-user-v2",
                "label": "查看用户详情 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/cluster-user-operations-v2/describe-user-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/cluster-user-operations-v2/list-users-v2",
                "label": "查看用户列表 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/cluster-user-operations-v2/list-users-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/cluster-user-operations-v2/drop-user-v2",
                "label": "删除用户 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/cluster-user-operations-v2/drop-user-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/cluster-user-operations-v2/update-user-v2",
                "label": "更新用户 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/cluster-user-operations-v2/update-user-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/cluster-user-operations-v2/grant-role-to-user-v2",
                "label": "授予用户角色 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/cluster-user-operations-v2/grant-role-to-user-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/cluster-user-operations-v2/revoke-role-from-user-v2",
                "label": "撤销用户角色 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/cluster-user-operations-v2/revoke-role-from-user-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Privilege Group Operations (V2)",
            "key": "category:v2/data-plane-v2/privilege-group-operations-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/privilege-group-operations-v2/create-privilege-group-v2",
                "label": "创建权限组 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/privilege-group-operations-v2/create-privilege-group-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/privilege-group-operations-v2/drop-privilege-group-v2",
                "label": "删除权限组 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/privilege-group-operations-v2/drop-privilege-group-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/privilege-group-operations-v2/list-privilege-groups-v2",
                "label": "列出权限组 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/privilege-group-operations-v2/list-privilege-groups-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/privilege-group-operations-v2/add-privileges-to-group-v2",
                "label": "向权限组添加权限 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/privilege-group-operations-v2/add-privileges-to-group-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/privilege-group-operations-v2/remove-privileges-from-group-v2",
                "label": "从权限组移除权限 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/privilege-group-operations-v2/remove-privileges-from-group-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Lake-Search (V2)",
            "key": "category:v2/data-plane-v2/lake-search-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/lake-search-v2/enable-lake-search-v2",
                "label": "启用湖检索型 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/lake-search-v2/enable-lake-search-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/lake-search-v2/describe-lake-search-status-v2",
                "label": "查看湖检索型状态 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/lake-search-v2/describe-lake-search-status-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Lake-Search Operations (V2)",
            "key": "category:v2/data-plane-v2/lake-search-operations-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/lake-search-operations-v2/create-lake-search-cluster-v2",
                "label": "创建湖检索型集群 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/lake-search-operations-v2/create-lake-search-cluster-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/lake-search-operations-v2/list-lake-search-clusters-v2",
                "label": "查看湖检索型集群列表 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/lake-search-operations-v2/list-lake-search-clusters-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/lake-search-operations-v2/delete-lake-search-cluster-v2",
                "label": "删除湖检索型集群 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/lake-search-operations-v2/delete-lake-search-cluster-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/lake-search-operations-v2/describe-lake-search-cluster-v2",
                "label": "查看湖检索型集群详情 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/lake-search-operations-v2/describe-lake-search-cluster-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/lake-search-operations-v2/update-lake-search-cluster-v2",
                "label": "更新湖检索型集群 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/lake-search-operations-v2/update-lake-search-cluster-v2"
              }
            ]
          },
          {
            "type": "category",
            "label": "Snapshot Operations (V2)",
            "key": "category:v2/data-plane-v2/snapshot-operations-v2",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/snapshot-operations-v2/get-restore-snapshot-job-state-v2",
                "label": "查看恢复快照任务详情 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/snapshot-operations-v2/get-restore-snapshot-job-state-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/snapshot-operations-v2/export-snapshot-v2",
                "label": "导出快照 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/snapshot-operations-v2/export-snapshot-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/snapshot-operations-v2/list-restore-snapshot-jobs-v2",
                "label": "查看恢复快照任务列表 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/snapshot-operations-v2/list-restore-snapshot-jobs-v2"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v2/data-plane/snapshot-operations-v2/restore-external-snapshot-v2",
                "label": "从外部存储恢复快照 (V2)",
                "key": "doc:api/restful/restful/v2/data-plane/snapshot-operations-v2/restore-external-snapshot-v2"
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "type": "category",
    "label": "V1",
    "key": "category:v1",
    "items": [
      {
        "type": "category",
        "label": "Control Plane (V1)",
        "key": "category:v1/control-plane-v1",
        "items": [
          {
            "type": "category",
            "label": "Import Operations (V1)",
            "key": "category:v1/control-plane-v1/import-operations",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v1/control-plane/import-operations/import",
                "label": "导入 (V1)",
                "key": "doc:api/restful/restful/v1/control-plane/import-operations/import"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v1/control-plane/import-operations/get-import-progress",
                "label": "查看导入进度 (V1)",
                "key": "doc:api/restful/restful/v1/control-plane/import-operations/get-import-progress"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v1/control-plane/import-operations/list-import-jobs",
                "label": "查看导入任务列表 (V1)",
                "key": "doc:api/restful/restful/v1/control-plane/import-operations/list-import-jobs"
              }
            ]
          },
          {
            "type": "category",
            "label": "Cloud Meta (V1)",
            "key": "category:v1/control-plane-v1/cloud-meta",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v1/control-plane/cloud-meta/list-cloud-providers",
                "label": "查看云服务提供商 (V1)",
                "key": "doc:api/restful/restful/v1/control-plane/cloud-meta/list-cloud-providers"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v1/control-plane/cloud-meta/list-cloud-regions",
                "label": "查看云服务区域 (V1)",
                "key": "doc:api/restful/restful/v1/control-plane/cloud-meta/list-cloud-regions"
              }
            ]
          },
          {
            "type": "category",
            "label": "Cluster Operations (V1)",
            "key": "category:v1/control-plane-v1/cluster-operations",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v1/control-plane/cluster-operations/list-clusters",
                "label": "查看集群列表 (V1)",
                "key": "doc:api/restful/restful/v1/control-plane/cluster-operations/list-clusters"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v1/control-plane/cluster-operations/query-metrics",
                "label": "查看集群指标 (V1)",
                "key": "doc:api/restful/restful/v1/control-plane/cluster-operations/query-metrics"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v1/control-plane/cluster-operations/create-cluster",
                "label": "创建集群 (V1)",
                "key": "doc:api/restful/restful/v1/control-plane/cluster-operations/create-cluster"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v1/control-plane/cluster-operations/describe-cluster",
                "label": "查看集群详情 (V1)",
                "key": "doc:api/restful/restful/v1/control-plane/cluster-operations/describe-cluster"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v1/control-plane/cluster-operations/drop-cluster",
                "label": "删除集群 (V1)",
                "key": "doc:api/restful/restful/v1/control-plane/cluster-operations/drop-cluster"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v1/control-plane/cluster-operations/modify-cluster",
                "label": "修改集群配置 (V1)",
                "key": "doc:api/restful/restful/v1/control-plane/cluster-operations/modify-cluster"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v1/control-plane/cluster-operations/resume-cluster",
                "label": "恢复集群 (V1)",
                "key": "doc:api/restful/restful/v1/control-plane/cluster-operations/resume-cluster"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v1/control-plane/cluster-operations/suspend-cluster",
                "label": "挂起集群 (V1)",
                "key": "doc:api/restful/restful/v1/control-plane/cluster-operations/suspend-cluster"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v1/control-plane/cluster-operations/create-serverless-cluster",
                "label": "创建 Serverless 集群 (V1)",
                "key": "doc:api/restful/restful/v1/control-plane/cluster-operations/create-serverless-cluster"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v1/control-plane/cluster-operations/list-projects",
                "label": "查看项目列表 (V1)",
                "key": "doc:api/restful/restful/v1/control-plane/cluster-operations/list-projects"
              }
            ]
          },
          {
            "type": "category",
            "label": "Pipeline Operations (V1)",
            "key": "category:v1/control-plane-v1/pipeline-operations",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v1/control-plane/pipeline-operations/describe-pipeline",
                "label": "查看 Pipeline 详情 (V1)",
                "key": "doc:api/restful/restful/v1/control-plane/pipeline-operations/describe-pipeline"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v1/control-plane/pipeline-operations/drop-pipeline",
                "label": "删除 Pipeline (V1)",
                "key": "doc:api/restful/restful/v1/control-plane/pipeline-operations/drop-pipeline"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v1/control-plane/pipeline-operations/create-pipeline",
                "label": "创建 Pipeline (V1)",
                "key": "doc:api/restful/restful/v1/control-plane/pipeline-operations/create-pipeline"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v1/control-plane/pipeline-operations/list-pipelines",
                "label": "查看 Pipeline 列表 (V1)",
                "key": "doc:api/restful/restful/v1/control-plane/pipeline-operations/list-pipelines"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v1/control-plane/pipeline-operations/run-pipeline",
                "label": "运行 Pipeline (V1)",
                "key": "doc:api/restful/restful/v1/control-plane/pipeline-operations/run-pipeline"
              }
            ]
          }
        ]
      },
      {
        "type": "category",
        "label": "Data Plane (V1)",
        "key": "category:v1/data-plane-v1",
        "items": [
          {
            "type": "category",
            "label": "Collection Operations (V1)",
            "key": "category:v1/data-plane-v1/collection-operations",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v1/data-plane/collection-operations/list-collections",
                "label": "查看 Collection 列表 (V1)",
                "key": "doc:api/restful/restful/v1/data-plane/collection-operations/list-collections"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v1/data-plane/collection-operations/create-collection",
                "label": "创建 Collection (V1)",
                "key": "doc:api/restful/restful/v1/data-plane/collection-operations/create-collection"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v1/data-plane/collection-operations/describe-collection",
                "label": "查看 Collection 详情 (V1)",
                "key": "doc:api/restful/restful/v1/data-plane/collection-operations/describe-collection"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v1/data-plane/collection-operations/drop-collection",
                "label": "删除 Collection (V1)",
                "key": "doc:api/restful/restful/v1/data-plane/collection-operations/drop-collection"
              }
            ]
          },
          {
            "type": "category",
            "label": "Vector Operations (V1)",
            "key": "category:v1/data-plane-v1/vector-operations",
            "items": [
              {
                "type": "doc",
                "id": "api/restful/restful/v1/data-plane/vector-operations/delete",
                "label": "删除 Entity (V1)",
                "key": "doc:api/restful/restful/v1/data-plane/vector-operations/delete"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v1/data-plane/vector-operations/insert",
                "label": "插入 Entity (V1)",
                "key": "doc:api/restful/restful/v1/data-plane/vector-operations/insert"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v1/data-plane/vector-operations/upsert",
                "label": "Upsert (V1)",
                "key": "doc:api/restful/restful/v1/data-plane/vector-operations/upsert"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v1/data-plane/vector-operations/search",
                "label": "搜索 (V1)",
                "key": "doc:api/restful/restful/v1/data-plane/vector-operations/search"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v1/data-plane/vector-operations/query",
                "label": "查询 (V1)",
                "key": "doc:api/restful/restful/v1/data-plane/vector-operations/query"
              },
              {
                "type": "doc",
                "id": "api/restful/restful/v1/data-plane/vector-operations/get",
                "label": "获取 Entity (V1)",
                "key": "doc:api/restful/restful/v1/data-plane/vector-operations/get"
              }
            ]
          }
        ]
      }
    ]
  }
]
