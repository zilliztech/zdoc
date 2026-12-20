module.exports = [
  {
    "type": "doc",
    "id": "api/python/python/python",
    "label": "Python SDK Reference"
  },
  {
    "type": "category",
    "label": "Data Import",
    "key": "category:api/python/python/dataimport",
    "items": [
      {
        "type": "doc",
        "id": "api/python/python/DataImport/DataImport-BulkFileType",
        "label": "BulkFileType",
        "key": "doc:api/python/python/DataImport/dataimport-bulkfiletype"
      },
      {
        "type": "doc",
        "id": "api/python/python/DataImport/DataImport-VolumeFileManager",
        "label": "VolumeFileManager",
        "key": "doc:api/python/python/DataImport/dataimport-volumefilemanager"
      },
      {
        "type": "doc",
        "id": "api/python/python/DataImport/DataImport-VolumeManager",
        "label": "VolumeManager",
        "key": "doc:api/python/python/DataImport/dataimport-volumemanager"
      },
      {
        "type": "doc",
        "id": "api/python/python/DataImport/DataImport-UploadPolicy",
        "label": "UploadPolicy",
        "key": "doc:api/python/python/DataImport/dataimport-uploadpolicy"
      },
      {
        "type": "doc",
        "id": "api/python/python/DataImport/DataImport-UploadProgress",
        "label": "UploadProgress",
        "key": "doc:api/python/python/DataImport/dataimport-uploadprogress"
      },
      {
        "type": "category",
        "label": "BulkImport",
        "key": "category:api/python/python/DataImport/bulkimport",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/DataImport/BulkImport/BulkImport-bulk_import",
            "label": "bulk_import()",
            "key": "doc:api/python/python/DataImport/BulkImport/bulkimport-bulkimport"
          },
          {
            "type": "doc",
            "id": "api/python/python/DataImport/BulkImport/BulkImport-get_import_progress",
            "label": "get_import_progress()",
            "key": "doc:api/python/python/DataImport/BulkImport/bulkimport-getimportprogress"
          },
          {
            "type": "doc",
            "id": "api/python/python/DataImport/BulkImport/BulkImport-list_import_jobs",
            "label": "list_import_jobs()",
            "key": "doc:api/python/python/DataImport/BulkImport/bulkimport-listimportjobs"
          },
          {
            "type": "doc",
            "id": "api/python/python/DataImport/BulkImport/BulkImport-abort_import",
            "label": "abort_import()",
            "key": "doc:api/python/python/DataImport/BulkImport/bulkimport-abortimport"
          },
          {
            "type": "doc",
            "id": "api/python/python/DataImport/BulkImport/BulkImport-commit_import",
            "label": "commit_import()",
            "key": "doc:api/python/python/DataImport/BulkImport/bulkimport-commitimport"
          }
        ]
      },
      {
        "type": "category",
        "label": "LocalBulkWriter",
        "key": "category:api/python/python/DataImport/localbulkwriter",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/DataImport/LocalBulkWriter/LocalBulkWriter-append_row",
            "label": "append_row()",
            "key": "doc:api/python/python/DataImport/LocalBulkWriter/localbulkwriter-appendrow"
          },
          {
            "type": "doc",
            "id": "api/python/python/DataImport/LocalBulkWriter/LocalBulkWriter-commit",
            "label": "commit()",
            "key": "doc:api/python/python/DataImport/LocalBulkWriter/localbulkwriter-commit"
          },
          {
            "type": "doc",
            "id": "api/python/python/DataImport/LocalBulkWriter/LocalBulkWriter-LocalBulkWriter",
            "label": "LocalBulkWriter",
            "key": "doc:api/python/python/DataImport/LocalBulkWriter/localbulkwriter-localbulkwriter"
          }
        ]
      },
      {
        "type": "category",
        "label": "RemoteBulkWriter",
        "key": "category:api/python/python/DataImport/remotebulkwriter",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/DataImport/RemoteBulkWriter/RemoteBulkWriter-append_row",
            "label": "append_row()",
            "key": "doc:api/python/python/DataImport/RemoteBulkWriter/remotebulkwriter-appendrow"
          },
          {
            "type": "doc",
            "id": "api/python/python/DataImport/RemoteBulkWriter/RemoteBulkWriter-AzureConnectParam",
            "label": "AzureConnectParam",
            "key": "doc:api/python/python/DataImport/RemoteBulkWriter/remotebulkwriter-azureconnectparam"
          },
          {
            "type": "doc",
            "id": "api/python/python/DataImport/RemoteBulkWriter/RemoteBulkWriter-commit",
            "label": "commit()",
            "key": "doc:api/python/python/DataImport/RemoteBulkWriter/remotebulkwriter-commit"
          },
          {
            "type": "doc",
            "id": "api/python/python/DataImport/RemoteBulkWriter/RemoteBulkWriter-RemoteBulkWriter",
            "label": "RemoteBulkWriter",
            "key": "doc:api/python/python/DataImport/RemoteBulkWriter/remotebulkwriter-remotebulkwriter"
          },
          {
            "type": "doc",
            "id": "api/python/python/DataImport/RemoteBulkWriter/RemoteBulkWriter-S3ConnectParam",
            "label": "S3ConnectParam",
            "key": "doc:api/python/python/DataImport/RemoteBulkWriter/remotebulkwriter-s3connectparam"
          }
        ]
      },
      {
        "type": "category",
        "label": "VolumeBulkWriter",
        "key": "category:api/python/python/DataImport/volumebulkwriter",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/DataImport/VolumeBulkWriter/VolumeBulkWriter-append_row",
            "label": "append_row()",
            "key": "doc:api/python/python/DataImport/VolumeBulkWriter/volumebulkwriter-appendrow"
          },
          {
            "type": "doc",
            "id": "api/python/python/DataImport/VolumeBulkWriter/VolumeBulkWriter-commit",
            "label": "commit()",
            "key": "doc:api/python/python/DataImport/VolumeBulkWriter/volumebulkwriter-commit"
          },
          {
            "type": "doc",
            "id": "api/python/python/DataImport/VolumeBulkWriter/VolumeBulkWriter-VolumeBulkWriter",
            "label": "VolumeBulkWriter",
            "key": "doc:api/python/python/DataImport/VolumeBulkWriter/volumebulkwriter-volumebulkwriter"
          }
        ]
      }
    ]
  },
  {
    "type": "category",
    "label": "FileResource",
    "key": "category:api/python/python/fileresource",
    "items": [
      {
        "type": "doc",
        "id": "api/python/python/FileResource/FileResource-add_file_resource",
        "label": "add_file_resource()",
        "key": "doc:api/python/python/FileResource/fileresource-addfileresource"
      },
      {
        "type": "doc",
        "id": "api/python/python/FileResource/FileResource-list_file_resources",
        "label": "list_file_resources()",
        "key": "doc:api/python/python/FileResource/fileresource-listfileresources"
      },
      {
        "type": "doc",
        "id": "api/python/python/FileResource/FileResource-remove_file_resource",
        "label": "remove_file_resource()",
        "key": "doc:api/python/python/FileResource/fileresource-removefileresource"
      }
    ]
  },
  {
    "type": "category",
    "label": "MilvusClient",
    "key": "category:api/python/python/milvusclient",
    "items": [
      {
        "type": "category",
        "label": "Authentication",
        "key": "category:api/python/python/MilvusClient/authentication",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-create_role",
            "label": "create_role()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-createrole"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-create_user",
            "label": "create_user()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-createuser"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-describe_role",
            "label": "describe_role()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-describerole"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-describe_user",
            "label": "describe_user()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-describeuser"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-drop_role",
            "label": "drop_role()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-droprole"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-drop_user",
            "label": "drop_user()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-dropuser"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-grant_privilege_v2",
            "label": "grant_privilege_v2()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-grantprivilegev2"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-grant_role",
            "label": "grant_role()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-grantrole"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-list_privilege_groups",
            "label": "list_privilege_groups()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-listprivilegegroups"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-list_roles",
            "label": "list_roles()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-listroles"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-list_users",
            "label": "list_users()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-listusers"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-remove_privileges_from_group",
            "label": "remove_privileges_from_group()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-removeprivilegesfromgroup"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-revoke_privilege_v2",
            "label": "revoke_privilege_v2()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-revokeprivilegev2"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-revoke_role",
            "label": "revoke_role()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-revokerole"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-update_password",
            "label": "update_password()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-updatepassword"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-alter_role",
            "label": "alter_role()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-alterrole"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-revoke_privilege",
            "label": "revoke_privilege()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-revokeprivilege"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-update_user",
            "label": "update_user()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-updateuser"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-add_privileges_to_group",
            "label": "add_privileges_to_group()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-addprivilegestogroup"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-create_privilege_group",
            "label": "create_privilege_group()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-createprivilegegroup"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-create_row_policy",
            "label": "create_row_policy()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-createrowpolicy"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-delete_rls_principal_tags",
            "label": "delete_rls_principal_tags()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-deleterlsprincipaltags"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-drop_privilege_group",
            "label": "drop_privilege_group()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-dropprivilegegroup"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-drop_row_policy",
            "label": "drop_row_policy()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-droprowpolicy"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-get_rls_principal_tags",
            "label": "get_rls_principal_tags()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-getrlsprincipaltags"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-grant_privilege",
            "label": "grant_privilege()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-grantprivilege"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-list_rls_principals",
            "label": "list_rls_principals()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-listrlsprincipals"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-list_row_policies",
            "label": "list_row_policies()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-listrowpolicies"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-set_rls_principal_tags",
            "label": "set_rls_principal_tags()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-setrlsprincipaltags"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Authentication/Authentication-update_row_policy",
            "label": "update_row_policy()",
            "key": "doc:api/python/python/MilvusClient/Authentication/authentication-updaterowpolicy"
          }
        ]
      },
      {
        "type": "category",
        "label": "Client",
        "key": "category:api/python/python/MilvusClient/client",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Client/Client-close",
            "label": "close()",
            "key": "doc:api/python/python/MilvusClient/Client/client-close"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Client/Client-MilvusClient",
            "label": "MilvusClient",
            "key": "doc:api/python/python/MilvusClient/Client/client-milvusclient"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Client/Client-AsyncMilvusClient",
            "label": "AsyncMilvusClient",
            "key": "doc:api/python/python/MilvusClient/Client/client-asyncmilvusclient"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Client/Client-session",
            "label": "session()",
            "key": "doc:api/python/python/MilvusClient/Client/client-session"
          }
        ]
      },
      {
        "type": "category",
        "label": "Collections",
        "key": "category:api/python/python/MilvusClient/collections",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-alter_alias",
            "label": "alter_alias()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-alteralias"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-alter_collection_field",
            "label": "alter_collection_field()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-altercollectionfield"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-alter_collection_properties",
            "label": "alter_collection_properties()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-altercollectionproperties"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-create_alias",
            "label": "create_alias()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-createalias"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-create_collection",
            "label": "create_collection()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-createcollection"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-add_function_field",
            "label": "add_function_field()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-addfunctionfield"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-create_schema",
            "label": "create_schema()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-createschema"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-run_analyzer",
            "label": "run_analyzer()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-runanalyzer"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-DataType",
            "label": "DataType",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-datatype"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-drop_function_field",
            "label": "drop_function_field()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-dropfunctionfield"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-describe_alias",
            "label": "describe_alias()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-describealias"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-describe_collection",
            "label": "describe_collection()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-describecollection"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-drop_alias",
            "label": "drop_alias()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-dropalias"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-drop_collection",
            "label": "drop_collection()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-dropcollection"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-drop_collection_properties",
            "label": "drop_collection_properties()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-dropcollectionproperties"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-get_collection_stats",
            "label": "get_collection_stats()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-getcollectionstats"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-has_collection",
            "label": "has_collection()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-hascollection"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-IndexType",
            "label": "IndexType",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-indextype"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-list_aliases",
            "label": "list_aliases()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-listaliases"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-list_collections",
            "label": "list_collections()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-listcollections"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-rename_collection",
            "label": "rename_collection()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-renamecollection"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-FunctionType",
            "label": "FunctionType",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-functiontype"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-add_collection_field",
            "label": "add_collection_field()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-addcollectionfield"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-add_collection_function",
            "label": "add_collection_function()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-addcollectionfunction"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-alter_collection_function",
            "label": "alter_collection_function()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-altercollectionfunction"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-drop_collection_function",
            "label": "drop_collection_function()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-dropcollectionfunction"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-truncate_collection",
            "label": "truncate_collection()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-truncatecollection"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-add_collection_struct_field",
            "label": "add_collection_struct_field()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-addcollectionstructfield"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-drop_collection_field",
            "label": "drop_collection_field()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-dropcollectionfield"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-get_refresh_external_collection_progress",
            "label": "get_refresh_external_collection_progress()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-getrefreshexternalcollectionprogress"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-list_refresh_external_collection_jobs",
            "label": "list_refresh_external_collection_jobs()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-listrefreshexternalcollectionjobs"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-refresh_external_collection",
            "label": "refresh_external_collection()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-refreshexternalcollection"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-CompactionTaskState",
            "label": "CompactionTaskState",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-compactiontaskstate"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-CompactionType",
            "label": "CompactionType",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-compactiontype"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-create_field_schema",
            "label": "create_field_schema()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-createfieldschema"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-create_struct_field_schema",
            "label": "create_struct_field_schema()",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-createstructfieldschema"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Collections/Collections-SegmentState",
            "label": "SegmentState",
            "key": "doc:api/python/python/MilvusClient/Collections/collections-segmentstate"
          },
          {
            "type": "category",
            "label": "CollectionSchema",
            "key": "category:api/python/python/MilvusClient/Collections/collectionschema",
            "items": [
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Collections/CollectionSchema/CollectionSchema-add_field",
                "label": "add_field()",
                "key": "doc:api/python/python/MilvusClient/Collections/CollectionSchema/collectionschema-addfield"
              },
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Collections/CollectionSchema/CollectionSchema-CollectionSchema",
                "label": "CollectionSchema",
                "key": "doc:api/python/python/MilvusClient/Collections/CollectionSchema/collectionschema-collectionschema"
              },
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Collections/CollectionSchema/CollectionSchema-construct_from_dict",
                "label": "construct_from_dict()",
                "key": "doc:api/python/python/MilvusClient/Collections/CollectionSchema/collectionschema-constructfromdict"
              },
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Collections/CollectionSchema/CollectionSchema-to_dict",
                "label": "to_dict()",
                "key": "doc:api/python/python/MilvusClient/Collections/CollectionSchema/collectionschema-todict"
              },
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Collections/CollectionSchema/CollectionSchema-verify",
                "label": "verify()",
                "key": "doc:api/python/python/MilvusClient/Collections/CollectionSchema/collectionschema-verify"
              }
            ]
          },
          {
            "type": "category",
            "label": "FieldSchema",
            "key": "category:api/python/python/MilvusClient/Collections/fieldschema",
            "items": [
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Collections/FieldSchema/FieldSchema-FieldSchema",
                "label": "FieldSchema",
                "key": "doc:api/python/python/MilvusClient/Collections/FieldSchema/fieldschema-fieldschema"
              },
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Collections/FieldSchema/FieldSchema-construct_from_dict",
                "label": "construct_from_dict()",
                "key": "doc:api/python/python/MilvusClient/Collections/FieldSchema/fieldschema-constructfromdict"
              },
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Collections/FieldSchema/FieldSchema-to_dict",
                "label": "to_dict()",
                "key": "doc:api/python/python/MilvusClient/Collections/FieldSchema/fieldschema-todict"
              }
            ]
          },
          {
            "type": "category",
            "label": "Function",
            "key": "category:api/python/python/MilvusClient/Collections/function",
            "items": [
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Collections/Function/Function-add_function",
                "label": "add_function()",
                "key": "doc:api/python/python/MilvusClient/Collections/Function/function-addfunction"
              },
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Collections/Function/Function-construct_from_dict",
                "label": "construct_from_dict()",
                "key": "doc:api/python/python/MilvusClient/Collections/Function/function-constructfromdict"
              },
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Collections/Function/Function-Function",
                "label": "Function",
                "key": "doc:api/python/python/MilvusClient/Collections/Function/function-function"
              },
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Collections/Function/Function-to_dict",
                "label": "to_dict()",
                "key": "doc:api/python/python/MilvusClient/Collections/Function/function-todict"
              },
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Collections/Function/Function-verify",
                "label": "verify()",
                "key": "doc:api/python/python/MilvusClient/Collections/Function/function-verify"
              }
            ]
          },
          {
            "type": "category",
            "label": "StructFieldSchema",
            "key": "category:api/python/python/MilvusClient/Collections/structfieldschema",
            "items": [
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Collections/StructFieldSchema/StructFieldSchema-add_field",
                "label": "add_field()",
                "key": "doc:api/python/python/MilvusClient/Collections/StructFieldSchema/structfieldschema-addfield"
              },
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Collections/StructFieldSchema/StructFieldSchema-construct_from_dict",
                "label": "construct_from_dict()",
                "key": "doc:api/python/python/MilvusClient/Collections/StructFieldSchema/structfieldschema-constructfromdict"
              },
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Collections/StructFieldSchema/StructFieldSchema-StructFieldSchema",
                "label": "StructFieldSchema",
                "key": "doc:api/python/python/MilvusClient/Collections/StructFieldSchema/structfieldschema-structfieldschema"
              },
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Collections/StructFieldSchema/StructFieldSchema-to_dict",
                "label": "to_dict()",
                "key": "doc:api/python/python/MilvusClient/Collections/StructFieldSchema/structfieldschema-todict"
              }
            ]
          }
        ]
      },
      {
        "type": "category",
        "label": "Database",
        "key": "category:api/python/python/MilvusClient/database",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Database/Database-alter_database_properties",
            "label": "alter_database_properties()",
            "key": "doc:api/python/python/MilvusClient/Database/database-alterdatabaseproperties"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Database/Database-create_database",
            "label": "create_database()",
            "key": "doc:api/python/python/MilvusClient/Database/database-createdatabase"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Database/Database-describe_database",
            "label": "describe_database()",
            "key": "doc:api/python/python/MilvusClient/Database/database-describedatabase"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Database/Database-drop_database",
            "label": "drop_database()",
            "key": "doc:api/python/python/MilvusClient/Database/database-dropdatabase"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Database/Database-drop_database_properties",
            "label": "drop_database_properties()",
            "key": "doc:api/python/python/MilvusClient/Database/database-dropdatabaseproperties"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Database/Database-list_databases",
            "label": "list_databases()",
            "key": "doc:api/python/python/MilvusClient/Database/database-listdatabases"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Database/Database-using_database",
            "label": "using_database()",
            "key": "doc:api/python/python/MilvusClient/Database/database-usingdatabase"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Database/Database-use_database",
            "label": "use_database()",
            "key": "doc:api/python/python/MilvusClient/Database/database-usedatabase"
          }
        ]
      },
      {
        "type": "category",
        "label": "Management",
        "key": "category:api/python/python/MilvusClient/management",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-add_index",
            "label": "add_index()",
            "key": "doc:api/python/python/MilvusClient/Management/management-addindex"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-compact",
            "label": "compact()",
            "key": "doc:api/python/python/MilvusClient/Management/management-compact"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-create_index",
            "label": "create_index()",
            "key": "doc:api/python/python/MilvusClient/Management/management-createindex"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-describe_index",
            "label": "describe_index()",
            "key": "doc:api/python/python/MilvusClient/Management/management-describeindex"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-drop_index",
            "label": "drop_index()",
            "key": "doc:api/python/python/MilvusClient/Management/management-dropindex"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-flush",
            "label": "flush()",
            "key": "doc:api/python/python/MilvusClient/Management/management-flush"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-get_load_state",
            "label": "get_load_state()",
            "key": "doc:api/python/python/MilvusClient/Management/management-getloadstate"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-list_indexes",
            "label": "list_indexes()",
            "key": "doc:api/python/python/MilvusClient/Management/management-listindexes"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-load_collection",
            "label": "load_collection()",
            "key": "doc:api/python/python/MilvusClient/Management/management-loadcollection"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-prepare_index_params",
            "label": "prepare_index_params()",
            "key": "doc:api/python/python/MilvusClient/Management/management-prepareindexparams"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-refresh_load",
            "label": "refresh_load()",
            "key": "doc:api/python/python/MilvusClient/Management/management-refreshload"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-release_collection",
            "label": "release_collection()",
            "key": "doc:api/python/python/MilvusClient/Management/management-releasecollection"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-alter_index_properties",
            "label": "alter_index_properties()",
            "key": "doc:api/python/python/MilvusClient/Management/management-alterindexproperties"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-drop_index_properties",
            "label": "drop_index_properties()",
            "key": "doc:api/python/python/MilvusClient/Management/management-dropindexproperties"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-dump_messages",
            "label": "dump_messages()",
            "key": "doc:api/python/python/MilvusClient/Management/management-dumpmessages"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-flush_all",
            "label": "flush_all()",
            "key": "doc:api/python/python/MilvusClient/Management/management-flushall"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-get_compaction_plans",
            "label": "get_compaction_plans()",
            "key": "doc:api/python/python/MilvusClient/Management/management-getcompactionplans"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-get_compaction_state",
            "label": "get_compaction_state()",
            "key": "doc:api/python/python/MilvusClient/Management/management-getcompactionstate"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-get_flush_all_state",
            "label": "get_flush_all_state()",
            "key": "doc:api/python/python/MilvusClient/Management/management-getflushallstate"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-get_replicate_info",
            "label": "get_replicate_info()",
            "key": "doc:api/python/python/MilvusClient/Management/management-getreplicateinfo"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-list_loaded_segments",
            "label": "list_loaded_segments()",
            "key": "doc:api/python/python/MilvusClient/Management/management-listloadedsegments"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-list_persistent_segments",
            "label": "list_persistent_segments()",
            "key": "doc:api/python/python/MilvusClient/Management/management-listpersistentsegments"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-optimize",
            "label": "optimize()",
            "key": "doc:api/python/python/MilvusClient/Management/management-optimize"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-list_compaction_tasks",
            "label": "list_compaction_tasks()",
            "key": "doc:api/python/python/MilvusClient/Management/management-listcompactiontasks"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-list_segments",
            "label": "list_segments()",
            "key": "doc:api/python/python/MilvusClient/Management/management-listsegments"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-get_server_type",
            "label": "get_server_type()",
            "key": "doc:api/python/python/MilvusClient/Management/management-getservertype"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Management/Management-get_server_version",
            "label": "get_server_version()",
            "key": "doc:api/python/python/MilvusClient/Management/management-getserverversion"
          }
        ]
      },
      {
        "type": "category",
        "label": "Partitions",
        "key": "category:api/python/python/MilvusClient/partitions",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Partitions/Partitions-create_partition",
            "label": "create_partition()",
            "key": "doc:api/python/python/MilvusClient/Partitions/partitions-createpartition"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Partitions/Partitions-drop_partition",
            "label": "drop_partition()",
            "key": "doc:api/python/python/MilvusClient/Partitions/partitions-droppartition"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Partitions/Partitions-get_partition_stats",
            "label": "get_partition_stats()",
            "key": "doc:api/python/python/MilvusClient/Partitions/partitions-getpartitionstats"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Partitions/Partitions-has_partition",
            "label": "has_partition()",
            "key": "doc:api/python/python/MilvusClient/Partitions/partitions-haspartition"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Partitions/Partitions-list_partitions",
            "label": "list_partitions()",
            "key": "doc:api/python/python/MilvusClient/Partitions/partitions-listpartitions"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Partitions/Partitions-load_partitions",
            "label": "load_partitions()",
            "key": "doc:api/python/python/MilvusClient/Partitions/partitions-loadpartitions"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Partitions/Partitions-release_partitions",
            "label": "release_partitions()",
            "key": "doc:api/python/python/MilvusClient/Partitions/partitions-releasepartitions"
          }
        ]
      },
      {
        "type": "category",
        "label": "Snapshot",
        "key": "category:api/python/python/MilvusClient/snapshot",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Snapshot/Snapshot-create_snapshot",
            "label": "create_snapshot()",
            "key": "doc:api/python/python/MilvusClient/Snapshot/snapshot-createsnapshot"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Snapshot/Snapshot-describe_snapshot",
            "label": "describe_snapshot()",
            "key": "doc:api/python/python/MilvusClient/Snapshot/snapshot-describesnapshot"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Snapshot/Snapshot-drop_snapshot",
            "label": "drop_snapshot()",
            "key": "doc:api/python/python/MilvusClient/Snapshot/snapshot-dropsnapshot"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Snapshot/Snapshot-get_restore_snapshot_state",
            "label": "get_restore_snapshot_state()",
            "key": "doc:api/python/python/MilvusClient/Snapshot/snapshot-getrestoresnapshotstate"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Snapshot/Snapshot-list_restore_snapshot_jobs",
            "label": "list_restore_snapshot_jobs()",
            "key": "doc:api/python/python/MilvusClient/Snapshot/snapshot-listrestoresnapshotjobs"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Snapshot/Snapshot-list_snapshots",
            "label": "list_snapshots()",
            "key": "doc:api/python/python/MilvusClient/Snapshot/snapshot-listsnapshots"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Snapshot/Snapshot-pin_snapshot_data",
            "label": "pin_snapshot_data()",
            "key": "doc:api/python/python/MilvusClient/Snapshot/snapshot-pinsnapshotdata"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Snapshot/Snapshot-restore_snapshot",
            "label": "restore_snapshot()",
            "key": "doc:api/python/python/MilvusClient/Snapshot/snapshot-restoresnapshot"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Snapshot/Snapshot-unpin_snapshot_data",
            "label": "unpin_snapshot_data()",
            "key": "doc:api/python/python/MilvusClient/Snapshot/snapshot-unpinsnapshotdata"
          }
        ]
      },
      {
        "type": "category",
        "label": "Vector",
        "key": "category:api/python/python/MilvusClient/vector",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Vector/Vector-delete",
            "label": "delete()",
            "key": "doc:api/python/python/MilvusClient/Vector/vector-delete"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Vector/Vector-FunctionChain",
            "label": "FunctionChain",
            "key": "doc:api/python/python/MilvusClient/Vector/vector-functionchain"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Vector/Vector-FunctionChainStage",
            "label": "FunctionChainStage",
            "key": "doc:api/python/python/MilvusClient/Vector/vector-functionchainstage"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Vector/Vector-get",
            "label": "get()",
            "key": "doc:api/python/python/MilvusClient/Vector/vector-get"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Vector/Vector-insert",
            "label": "insert()",
            "key": "doc:api/python/python/MilvusClient/Vector/vector-insert"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Vector/Vector-query",
            "label": "query()",
            "key": "doc:api/python/python/MilvusClient/Vector/vector-query"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Vector/Vector-query_iterator",
            "label": "query_iterator()",
            "key": "doc:api/python/python/MilvusClient/Vector/vector-queryiterator"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Vector/Vector-search",
            "label": "search()",
            "key": "doc:api/python/python/MilvusClient/Vector/vector-search"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Vector/Vector-search_iterator",
            "label": "search_iterator()",
            "key": "doc:api/python/python/MilvusClient/Vector/vector-searchiterator"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Vector/Vector-upsert",
            "label": "upsert()",
            "key": "doc:api/python/python/MilvusClient/Vector/vector-upsert"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Vector/Vector-hybrid_search",
            "label": "hybrid_search()",
            "key": "doc:api/python/python/MilvusClient/Vector/vector-hybridsearch"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Vector/Vector-AggregationBucket",
            "label": "AggregationBucket",
            "key": "doc:api/python/python/MilvusClient/Vector/vector-aggregationbucket"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Vector/Vector-AggregationHit",
            "label": "AggregationHit",
            "key": "doc:api/python/python/MilvusClient/Vector/vector-aggregationhit"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Vector/Vector-FunctionScore",
            "label": "FunctionScore",
            "key": "doc:api/python/python/MilvusClient/Vector/vector-functionscore"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Vector/Vector-SearchAggregation",
            "label": "SearchAggregation",
            "key": "doc:api/python/python/MilvusClient/Vector/vector-searchaggregation"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Vector/Vector-TopHits",
            "label": "TopHits",
            "key": "doc:api/python/python/MilvusClient/Vector/vector-tophits"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/Vector/Vector-BaseRanker",
            "label": "BaseRanker",
            "key": "doc:api/python/python/MilvusClient/Vector/vector-baseranker"
          },
          {
            "type": "category",
            "label": "EmbeddingList",
            "key": "category:api/python/python/MilvusClient/Vector/embeddinglist",
            "items": [
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Vector/EmbeddingList/EmbeddingList-add",
                "label": "add()",
                "key": "doc:api/python/python/MilvusClient/Vector/EmbeddingList/embeddinglist-add"
              },
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Vector/EmbeddingList/EmbeddingList-add_batch",
                "label": "add_batch()",
                "key": "doc:api/python/python/MilvusClient/Vector/EmbeddingList/embeddinglist-addbatch"
              },
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Vector/EmbeddingList/EmbeddingList-clear",
                "label": "clear()",
                "key": "doc:api/python/python/MilvusClient/Vector/EmbeddingList/embeddinglist-clear"
              },
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Vector/EmbeddingList/EmbeddingList-EmbeddingList",
                "label": "EmbeddingList",
                "key": "doc:api/python/python/MilvusClient/Vector/EmbeddingList/embeddinglist-embeddinglist"
              },
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Vector/EmbeddingList/EmbeddingList-to_flat_array",
                "label": "to_flat_array()",
                "key": "doc:api/python/python/MilvusClient/Vector/EmbeddingList/embeddinglist-toflatarray"
              },
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Vector/EmbeddingList/EmbeddingList-to_numpy",
                "label": "to_numpy()",
                "key": "doc:api/python/python/MilvusClient/Vector/EmbeddingList/embeddinglist-tonumpy"
              }
            ]
          },
          {
            "type": "category",
            "label": "FieldOp",
            "key": "category:api/python/python/MilvusClient/Vector/fieldop",
            "items": [
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Vector/FieldOp/FieldOp-array_append",
                "label": "array_append()",
                "key": "doc:api/python/python/MilvusClient/Vector/FieldOp/fieldop-arrayappend"
              },
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Vector/FieldOp/FieldOp-array_remove",
                "label": "array_remove()",
                "key": "doc:api/python/python/MilvusClient/Vector/FieldOp/fieldop-arrayremove"
              },
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Vector/FieldOp/FieldOp-FieldOp",
                "label": "FieldOp",
                "key": "doc:api/python/python/MilvusClient/Vector/FieldOp/fieldop-fieldop"
              },
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Vector/FieldOp/FieldOp-FieldOpType",
                "label": "FieldOpType",
                "key": "doc:api/python/python/MilvusClient/Vector/FieldOp/fieldop-fieldoptype"
              },
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Vector/FieldOp/FieldOp-replace",
                "label": "replace()",
                "key": "doc:api/python/python/MilvusClient/Vector/FieldOp/fieldop-replace"
              },
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Vector/FieldOp/FieldOp-path_replace",
                "label": "path_replace()",
                "key": "doc:api/python/python/MilvusClient/Vector/FieldOp/fieldop-pathreplace"
              }
            ]
          },
          {
            "type": "category",
            "label": "Highlighter",
            "key": "category:api/python/python/MilvusClient/Vector/highlighter",
            "items": [
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Vector/Highlighter/Highlighter-LexicalHighlighter",
                "label": "LexicalHighlighter",
                "key": "doc:api/python/python/MilvusClient/Vector/Highlighter/highlighter-lexicalhighlighter"
              },
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Vector/Highlighter/Highlighter-with_query",
                "label": "with_query()",
                "key": "doc:api/python/python/MilvusClient/Vector/Highlighter/highlighter-withquery"
              },
              {
                "type": "doc",
                "id": "api/python/python/MilvusClient/Vector/Highlighter/Highlighter-SemanticHighlighter",
                "label": "SemanticHighlighter",
                "key": "doc:api/python/python/MilvusClient/Vector/Highlighter/highlighter-semantichighlighter"
              }
            ]
          }
        ]
      },
      {
        "type": "category",
        "label": "ResourceGroup",
        "key": "category:api/python/python/MilvusClient/resourcegroup",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/ResourceGroup/ResourceGroup-create_resource_group",
            "label": "create_resource_group()",
            "key": "doc:api/python/python/MilvusClient/ResourceGroup/resourcegroup-createresourcegroup"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/ResourceGroup/ResourceGroup-describe_replica",
            "label": "describe_replica()",
            "key": "doc:api/python/python/MilvusClient/ResourceGroup/resourcegroup-describereplica"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/ResourceGroup/ResourceGroup-describe_resource_group",
            "label": "describe_resource_group()",
            "key": "doc:api/python/python/MilvusClient/ResourceGroup/resourcegroup-describeresourcegroup"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/ResourceGroup/ResourceGroup-drop_resource_group",
            "label": "drop_resource_group()",
            "key": "doc:api/python/python/MilvusClient/ResourceGroup/resourcegroup-dropresourcegroup"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/ResourceGroup/ResourceGroup-get_replicate_configuration",
            "label": "get_replicate_configuration()",
            "key": "doc:api/python/python/MilvusClient/ResourceGroup/resourcegroup-getreplicateconfiguration"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/ResourceGroup/ResourceGroup-list_resource_groups",
            "label": "list_resource_groups()",
            "key": "doc:api/python/python/MilvusClient/ResourceGroup/resourcegroup-listresourcegroups"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/ResourceGroup/ResourceGroup-ResourceGroupConfig",
            "label": "ResourceGroupConfig",
            "key": "doc:api/python/python/MilvusClient/ResourceGroup/resourcegroup-resourcegroupconfig"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/ResourceGroup/ResourceGroup-transfer_replica",
            "label": "transfer_replica()",
            "key": "doc:api/python/python/MilvusClient/ResourceGroup/resourcegroup-transferreplica"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/ResourceGroup/ResourceGroup-update_replicate_configuration",
            "label": "update_replicate_configuration()",
            "key": "doc:api/python/python/MilvusClient/ResourceGroup/resourcegroup-updatereplicateconfiguration"
          },
          {
            "type": "doc",
            "id": "api/python/python/MilvusClient/ResourceGroup/ResourceGroup-update_resource_groups",
            "label": "update_resource_groups()",
            "key": "doc:api/python/python/MilvusClient/ResourceGroup/resourcegroup-updateresourcegroups"
          }
        ]
      }
    ]
  },
  {
    "type": "category",
    "label": "Volume",
    "key": "category:api/python/python/volume",
    "items": [
      {
        "type": "category",
        "label": "VolumeFileManager",
        "key": "category:api/python/python/Volume/volumefilemanager",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/Volume/VolumeFileManager/VolumeFileManager-upload_file_to_volume",
            "label": "upload_file_to_volume()",
            "key": "doc:api/python/python/Volume/VolumeFileManager/volumefilemanager-uploadfiletovolume"
          }
        ]
      },
      {
        "type": "category",
        "label": "VolumeManager",
        "key": "category:api/python/python/Volume/volumemanager",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/Volume/VolumeManager/VolumeManager-create_volume",
            "label": "create_volume()",
            "key": "doc:api/python/python/Volume/VolumeManager/volumemanager-createvolume"
          },
          {
            "type": "doc",
            "id": "api/python/python/Volume/VolumeManager/VolumeManager-delete_volume",
            "label": "delete_volume()",
            "key": "doc:api/python/python/Volume/VolumeManager/volumemanager-deletevolume"
          },
          {
            "type": "doc",
            "id": "api/python/python/Volume/VolumeManager/VolumeManager-describe_volume",
            "label": "describe_volume()",
            "key": "doc:api/python/python/Volume/VolumeManager/volumemanager-describevolume"
          },
          {
            "type": "doc",
            "id": "api/python/python/Volume/VolumeManager/VolumeManager-list_volumes",
            "label": "list_volumes()",
            "key": "doc:api/python/python/Volume/VolumeManager/volumemanager-listvolumes"
          }
        ]
      }
    ]
  },
  {
    "type": "category",
    "label": "EmbeddingModels",
    "key": "category:api/python/python/embeddingmodels",
    "items": [
      {
        "type": "category",
        "label": "BGEM3EmbeddingFunction",
        "key": "category:api/python/python/EmbeddingModels/bgem3embeddingfunction",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/BGEM3EmbeddingFunction/BGEM3EmbeddingFunction-BGEM3EmbeddingFunction",
            "label": "BGEM3EmbeddingFunction",
            "key": "doc:api/python/python/EmbeddingModels/BGEM3EmbeddingFunction/bgem3embeddingfunction-bgem3embeddingfunction"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/BGEM3EmbeddingFunction/BGEM3EmbeddingFunction-encode_documents",
            "label": "encode_documents()",
            "key": "doc:api/python/python/EmbeddingModels/BGEM3EmbeddingFunction/bgem3embeddingfunction-encodedocuments"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/BGEM3EmbeddingFunction/BGEM3EmbeddingFunction-encode_queries",
            "label": "encode_queries()",
            "key": "doc:api/python/python/EmbeddingModels/BGEM3EmbeddingFunction/bgem3embeddingfunction-encodequeries"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/BGEM3EmbeddingFunction/BGEM3EmbeddingFunction-__call__",
            "label": "\\\\_\\\\_call\\\\_\\\\_()",
            "key": "doc:api/python/python/EmbeddingModels/BGEM3EmbeddingFunction/bgem3embeddingfunction-call"
          }
        ]
      },
      {
        "type": "category",
        "label": "CohereEmbeddingFunction",
        "key": "category:api/python/python/EmbeddingModels/cohereembeddingfunction",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/CohereEmbeddingFunction/CohereEmbeddingFunction-CohereEmbeddingFunction",
            "label": "CohereEmbeddingFunction",
            "key": "doc:api/python/python/EmbeddingModels/CohereEmbeddingFunction/cohereembeddingfunction-cohereembeddingfunction"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/CohereEmbeddingFunction/CohereEmbeddingFunction-encode_documents",
            "label": "encode_documents()",
            "key": "doc:api/python/python/EmbeddingModels/CohereEmbeddingFunction/cohereembeddingfunction-encodedocuments"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/CohereEmbeddingFunction/CohereEmbeddingFunction-encode_queries",
            "label": "encode_queries()",
            "key": "doc:api/python/python/EmbeddingModels/CohereEmbeddingFunction/cohereembeddingfunction-encodequeries"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/CohereEmbeddingFunction/CohereEmbeddingFunction-__call__",
            "label": "\\\\_\\\\_call\\\\_\\\\_()",
            "key": "doc:api/python/python/EmbeddingModels/CohereEmbeddingFunction/cohereembeddingfunction-call"
          }
        ]
      },
      {
        "type": "category",
        "label": "GeminiEmbeddingFunction",
        "key": "category:api/python/python/EmbeddingModels/geminiembeddingfunction",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/GeminiEmbeddingFunction/GeminiEmbeddingFunction-encode_documents",
            "label": "encode_documents()",
            "key": "doc:api/python/python/EmbeddingModels/GeminiEmbeddingFunction/geminiembeddingfunction-encodedocuments"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/GeminiEmbeddingFunction/GeminiEmbeddingFunction-encode_queries",
            "label": "encode_queries()",
            "key": "doc:api/python/python/EmbeddingModels/GeminiEmbeddingFunction/geminiembeddingfunction-encodequeries"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/GeminiEmbeddingFunction/GeminiEmbeddingFunction-GeminiEmbeddingFunction",
            "label": "GeminiEmbeddingFunction",
            "key": "doc:api/python/python/EmbeddingModels/GeminiEmbeddingFunction/geminiembeddingfunction-geminiembeddingfunction"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/GeminiEmbeddingFunction/GeminiEmbeddingFunction-__call__",
            "label": "\\\\_\\\\_call\\\\_\\\\_()",
            "key": "doc:api/python/python/EmbeddingModels/GeminiEmbeddingFunction/geminiembeddingfunction-call"
          }
        ]
      },
      {
        "type": "category",
        "label": "InstructorEmbeddingFunction",
        "key": "category:api/python/python/EmbeddingModels/instructorembeddingfunction",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/InstructorEmbeddingFunction/InstructorEmbeddingFunction-encode_documents",
            "label": "encode_documents()",
            "key": "doc:api/python/python/EmbeddingModels/InstructorEmbeddingFunction/instructorembeddingfunction-encodedocuments"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/InstructorEmbeddingFunction/InstructorEmbeddingFunction-encode_queries",
            "label": "encode_queries()",
            "key": "doc:api/python/python/EmbeddingModels/InstructorEmbeddingFunction/instructorembeddingfunction-encodequeries"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/InstructorEmbeddingFunction/InstructorEmbeddingFunction-InstructorEmbeddingFunction",
            "label": "InstructorEmbeddingFunction",
            "key": "doc:api/python/python/EmbeddingModels/InstructorEmbeddingFunction/instructorembeddingfunction-instructorembeddingfunction"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/InstructorEmbeddingFunction/InstructorEmbeddingFunction-__call__",
            "label": "\\\\_\\\\_call\\\\_\\\\_()",
            "key": "doc:api/python/python/EmbeddingModels/InstructorEmbeddingFunction/instructorembeddingfunction-call"
          }
        ]
      },
      {
        "type": "category",
        "label": "JinaEmbeddingFunction",
        "key": "category:api/python/python/EmbeddingModels/jinaembeddingfunction",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/JinaEmbeddingFunction/JinaEmbeddingFunction-encode_documents",
            "label": "encode_documents()",
            "key": "doc:api/python/python/EmbeddingModels/JinaEmbeddingFunction/jinaembeddingfunction-encodedocuments"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/JinaEmbeddingFunction/JinaEmbeddingFunction-encode_queries",
            "label": "encode_queries()",
            "key": "doc:api/python/python/EmbeddingModels/JinaEmbeddingFunction/jinaembeddingfunction-encodequeries"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/JinaEmbeddingFunction/JinaEmbeddingFunction-JinaEmbeddingFunction",
            "label": "JinaEmbeddingFunction",
            "key": "doc:api/python/python/EmbeddingModels/JinaEmbeddingFunction/jinaembeddingfunction-jinaembeddingfunction"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/JinaEmbeddingFunction/JinaEmbeddingFunction-__call__",
            "label": "\\\\_\\\\_call\\\\_\\\\_()",
            "key": "doc:api/python/python/EmbeddingModels/JinaEmbeddingFunction/jinaembeddingfunction-call"
          }
        ]
      },
      {
        "type": "category",
        "label": "MGTEEmbeddingFunction",
        "key": "category:api/python/python/EmbeddingModels/mgteembeddingfunction",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/MGTEEmbeddingFunction/MGTEEmbeddingFunction-encode_documents",
            "label": "encode_documents()",
            "key": "doc:api/python/python/EmbeddingModels/MGTEEmbeddingFunction/mgteembeddingfunction-encodedocuments"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/MGTEEmbeddingFunction/MGTEEmbeddingFunction-encode_queries",
            "label": "encode_queries()",
            "key": "doc:api/python/python/EmbeddingModels/MGTEEmbeddingFunction/mgteembeddingfunction-encodequeries"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/MGTEEmbeddingFunction/MGTEEmbeddingFunction-MGTEEmbeddingFunction",
            "label": "MGTEEmbeddingFunction",
            "key": "doc:api/python/python/EmbeddingModels/MGTEEmbeddingFunction/mgteembeddingfunction-mgteembeddingfunction"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/MGTEEmbeddingFunction/MGTEEmbeddingFunction-__call__",
            "label": "\\\\_\\\\_call\\\\_\\\\_()",
            "key": "doc:api/python/python/EmbeddingModels/MGTEEmbeddingFunction/mgteembeddingfunction-call"
          }
        ]
      },
      {
        "type": "category",
        "label": "MistralAIEmbeddingFunction",
        "key": "category:api/python/python/EmbeddingModels/mistralaiembeddingfunction",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/MistralAIEmbeddingFunction/MistralAIEmbeddingFunction-encode_documents",
            "label": "encode_documents()",
            "key": "doc:api/python/python/EmbeddingModels/MistralAIEmbeddingFunction/mistralaiembeddingfunction-encodedocuments"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/MistralAIEmbeddingFunction/MistralAIEmbeddingFunction-encode_queries",
            "label": "encode_queries()",
            "key": "doc:api/python/python/EmbeddingModels/MistralAIEmbeddingFunction/mistralaiembeddingfunction-encodequeries"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/MistralAIEmbeddingFunction/MistralAIEmbeddingFunction-MistralAIEmbeddingFunction",
            "label": "MistralAIEmbeddingFunction",
            "key": "doc:api/python/python/EmbeddingModels/MistralAIEmbeddingFunction/mistralaiembeddingfunction-mistralaiembeddingfunction"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/MistralAIEmbeddingFunction/MistralAIEmbeddingFunction-__call__",
            "label": "\\\\_\\\\_call\\\\_\\\\_()",
            "key": "doc:api/python/python/EmbeddingModels/MistralAIEmbeddingFunction/mistralaiembeddingfunction-call"
          }
        ]
      },
      {
        "type": "category",
        "label": "Model2VecEmbeddingFunction",
        "key": "category:api/python/python/EmbeddingModels/model2vecembeddingfunction",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/Model2VecEmbeddingFunction/Model2VecEmbeddingFunction-encode_documents",
            "label": "encode_documents()",
            "key": "doc:api/python/python/EmbeddingModels/Model2VecEmbeddingFunction/model2vecembeddingfunction-encodedocuments"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/Model2VecEmbeddingFunction/Model2VecEmbeddingFunction-encode_queries",
            "label": "encode_queries()",
            "key": "doc:api/python/python/EmbeddingModels/Model2VecEmbeddingFunction/model2vecembeddingfunction-encodequeries"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/Model2VecEmbeddingFunction/Model2VecEmbeddingFunction-Model2VecEmbeddingFunction",
            "label": "Model2VecEmbeddingFunction",
            "key": "doc:api/python/python/EmbeddingModels/Model2VecEmbeddingFunction/model2vecembeddingfunction-model2vecembeddingfunction"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/Model2VecEmbeddingFunction/Model2VecEmbeddingFunction-__call__",
            "label": "\\\\_\\\\_call\\\\_\\\\_()",
            "key": "doc:api/python/python/EmbeddingModels/Model2VecEmbeddingFunction/model2vecembeddingfunction-call"
          }
        ]
      },
      {
        "type": "category",
        "label": "NomicEmbeddingFunction",
        "key": "category:api/python/python/EmbeddingModels/nomicembeddingfunction",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/NomicEmbeddingFunction/NomicEmbeddingFunction-encode_documents",
            "label": "encode_documents()",
            "key": "doc:api/python/python/EmbeddingModels/NomicEmbeddingFunction/nomicembeddingfunction-encodedocuments"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/NomicEmbeddingFunction/NomicEmbeddingFunction-encode_queries",
            "label": "encode_queries()",
            "key": "doc:api/python/python/EmbeddingModels/NomicEmbeddingFunction/nomicembeddingfunction-encodequeries"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/NomicEmbeddingFunction/NomicEmbeddingFunction-NomicEmbeddingFunction",
            "label": "NomicEmbeddingFunction",
            "key": "doc:api/python/python/EmbeddingModels/NomicEmbeddingFunction/nomicembeddingfunction-nomicembeddingfunction"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/NomicEmbeddingFunction/NomicEmbeddingFunction-__call__",
            "label": "\\\\_\\\\_call\\\\_\\\\_()",
            "key": "doc:api/python/python/EmbeddingModels/NomicEmbeddingFunction/nomicembeddingfunction-call"
          }
        ]
      },
      {
        "type": "category",
        "label": "OnnxEmbeddingFunction",
        "key": "category:api/python/python/EmbeddingModels/onnxembeddingfunction",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/OnnxEmbeddingFunction/OnnxEmbeddingFunction-encode_documents",
            "label": "encode_documents()",
            "key": "doc:api/python/python/EmbeddingModels/OnnxEmbeddingFunction/onnxembeddingfunction-encodedocuments"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/OnnxEmbeddingFunction/OnnxEmbeddingFunction-encode_queries",
            "label": "encode_queries()",
            "key": "doc:api/python/python/EmbeddingModels/OnnxEmbeddingFunction/onnxembeddingfunction-encodequeries"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/OnnxEmbeddingFunction/OnnxEmbeddingFunction-OnnxEmbeddingFunction",
            "label": "OnnxEmbeddingFunction",
            "key": "doc:api/python/python/EmbeddingModels/OnnxEmbeddingFunction/onnxembeddingfunction-onnxembeddingfunction"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/OnnxEmbeddingFunction/OnnxEmbeddingFunction-__call__",
            "label": "\\\\_\\\\_call\\\\_\\\\_()",
            "key": "doc:api/python/python/EmbeddingModels/OnnxEmbeddingFunction/onnxembeddingfunction-call"
          }
        ]
      },
      {
        "type": "category",
        "label": "OpenAIEmbeddingFunction",
        "key": "category:api/python/python/EmbeddingModels/openaiembeddingfunction",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/OpenAIEmbeddingFunction/OpenAIEmbeddingFunction-encode_documents",
            "label": "encode_documents()",
            "key": "doc:api/python/python/EmbeddingModels/OpenAIEmbeddingFunction/openaiembeddingfunction-encodedocuments"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/OpenAIEmbeddingFunction/OpenAIEmbeddingFunction-encode_queries",
            "label": "encode_queries()",
            "key": "doc:api/python/python/EmbeddingModels/OpenAIEmbeddingFunction/openaiembeddingfunction-encodequeries"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/OpenAIEmbeddingFunction/OpenAIEmbeddingFunction-OpenAIEmbeddingFunction",
            "label": "OpenAIEmbeddingFunction",
            "key": "doc:api/python/python/EmbeddingModels/OpenAIEmbeddingFunction/openaiembeddingfunction-openaiembeddingfunction"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/OpenAIEmbeddingFunction/OpenAIEmbeddingFunction-__call__",
            "label": "\\\\_\\\\_call\\\\_\\\\_()",
            "key": "doc:api/python/python/EmbeddingModels/OpenAIEmbeddingFunction/openaiembeddingfunction-call"
          }
        ]
      },
      {
        "type": "category",
        "label": "SentenceTransformerEmbeddingFunction",
        "key": "category:api/python/python/EmbeddingModels/sentencetransformerembeddingfunction",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/SentenceTransformerEmbeddingFunction/SentenceTransformerEmbeddingFunction-encode_documents",
            "label": "encode_documents()",
            "key": "doc:api/python/python/EmbeddingModels/SentenceTransformerEmbeddingFunction/sentencetransformerembeddingfunction-encodedocuments"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/SentenceTransformerEmbeddingFunction/SentenceTransformerEmbeddingFunction-encode_queries",
            "label": "encode_queries()",
            "key": "doc:api/python/python/EmbeddingModels/SentenceTransformerEmbeddingFunction/sentencetransformerembeddingfunction-encodequeries"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/SentenceTransformerEmbeddingFunction/SentenceTransformerEmbeddingFunction-SentenceTransformerEmbeddingFunction",
            "label": "SentenceTransformerEmbeddingFunction",
            "key": "doc:api/python/python/EmbeddingModels/SentenceTransformerEmbeddingFunction/sentencetransformerembeddingfunction-sentencetransformerembeddingfunction"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/SentenceTransformerEmbeddingFunction/SentenceTransformerEmbeddingFunction-__call__",
            "label": "\\\\_\\\\_call\\\\_\\\\_()",
            "key": "doc:api/python/python/EmbeddingModels/SentenceTransformerEmbeddingFunction/sentencetransformerembeddingfunction-call"
          }
        ]
      },
      {
        "type": "category",
        "label": "SpladeEmbeddingFunction",
        "key": "category:api/python/python/EmbeddingModels/spladeembeddingfunction",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/SpladeEmbeddingFunction/SpladeEmbeddingFunction-encode_documents",
            "label": "encode_documents()",
            "key": "doc:api/python/python/EmbeddingModels/SpladeEmbeddingFunction/spladeembeddingfunction-encodedocuments"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/SpladeEmbeddingFunction/SpladeEmbeddingFunction-encode_queries",
            "label": "encode_queries()",
            "key": "doc:api/python/python/EmbeddingModels/SpladeEmbeddingFunction/spladeembeddingfunction-encodequeries"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/SpladeEmbeddingFunction/SpladeEmbeddingFunction-SpladeEmbeddingFunction",
            "label": "SpladeEmbeddingFunction",
            "key": "doc:api/python/python/EmbeddingModels/SpladeEmbeddingFunction/spladeembeddingfunction-spladeembeddingfunction"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/SpladeEmbeddingFunction/SpladeEmbeddingFunction-__call__",
            "label": "\\\\_\\\\_call\\\\_\\\\_()",
            "key": "doc:api/python/python/EmbeddingModels/SpladeEmbeddingFunction/spladeembeddingfunction-call"
          }
        ]
      },
      {
        "type": "category",
        "label": "VoyageEmbeddingFunction",
        "key": "category:api/python/python/EmbeddingModels/voyageembeddingfunction",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/VoyageEmbeddingFunction/VoyageEmbeddingFunction-encode_documents",
            "label": "encode_documents()",
            "key": "doc:api/python/python/EmbeddingModels/VoyageEmbeddingFunction/voyageembeddingfunction-encodedocuments"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/VoyageEmbeddingFunction/VoyageEmbeddingFunction-encode_queries",
            "label": "encode_queries()",
            "key": "doc:api/python/python/EmbeddingModels/VoyageEmbeddingFunction/voyageembeddingfunction-encodequeries"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/VoyageEmbeddingFunction/VoyageEmbeddingFunction-VoyageEmbeddingFunction",
            "label": "VoyageEmbeddingFunction",
            "key": "doc:api/python/python/EmbeddingModels/VoyageEmbeddingFunction/voyageembeddingfunction-voyageembeddingfunction"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/VoyageEmbeddingFunction/VoyageEmbeddingFunction-__call__",
            "label": "\\\\_\\\\_call\\\\_\\\\_()",
            "key": "doc:api/python/python/EmbeddingModels/VoyageEmbeddingFunction/voyageembeddingfunction-call"
          }
        ]
      },
      {
        "type": "category",
        "label": "BM25EmbeddingFunction",
        "key": "category:api/python/python/EmbeddingModels/bm25embeddingfunction",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/BM25EmbeddingFunction/BM25EmbeddingFunction-BM25EmbeddingFunction",
            "label": "BM25EmbeddingFunction",
            "key": "doc:api/python/python/EmbeddingModels/BM25EmbeddingFunction/bm25embeddingfunction-bm25embeddingfunction"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/BM25EmbeddingFunction/BM25EmbeddingFunction-encode_documents",
            "label": "encode_documents()",
            "key": "doc:api/python/python/EmbeddingModels/BM25EmbeddingFunction/bm25embeddingfunction-encodedocuments"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/BM25EmbeddingFunction/BM25EmbeddingFunction-encode_queries",
            "label": "encode_queries()",
            "key": "doc:api/python/python/EmbeddingModels/BM25EmbeddingFunction/bm25embeddingfunction-encodequeries"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/BM25EmbeddingFunction/BM25EmbeddingFunction-fit",
            "label": "fit()",
            "key": "doc:api/python/python/EmbeddingModels/BM25EmbeddingFunction/bm25embeddingfunction-fit"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/BM25EmbeddingFunction/BM25EmbeddingFunction-load",
            "label": "load()",
            "key": "doc:api/python/python/EmbeddingModels/BM25EmbeddingFunction/bm25embeddingfunction-load"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/BM25EmbeddingFunction/BM25EmbeddingFunction-save",
            "label": "save()",
            "key": "doc:api/python/python/EmbeddingModels/BM25EmbeddingFunction/bm25embeddingfunction-save"
          }
        ]
      },
      {
        "type": "category",
        "label": "TEIEmbeddingFunction",
        "key": "category:api/python/python/EmbeddingModels/teiembeddingfunction",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/TEIEmbeddingFunction/TEIEmbeddingFunction-__call__",
            "label": "\\\\_\\\\_call\\\\_\\\\_()",
            "key": "doc:api/python/python/EmbeddingModels/TEIEmbeddingFunction/teiembeddingfunction-call"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/TEIEmbeddingFunction/TEIEmbeddingFunction-encode_documents",
            "label": "encode_documents()",
            "key": "doc:api/python/python/EmbeddingModels/TEIEmbeddingFunction/teiembeddingfunction-encodedocuments"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/TEIEmbeddingFunction/TEIEmbeddingFunction-encode_queries",
            "label": "encode_queries()",
            "key": "doc:api/python/python/EmbeddingModels/TEIEmbeddingFunction/teiembeddingfunction-encodequeries"
          },
          {
            "type": "doc",
            "id": "api/python/python/EmbeddingModels/TEIEmbeddingFunction/TEIEmbeddingFunction-TEIEmbeddingFunction",
            "label": "TEIEmbeddingFunction",
            "key": "doc:api/python/python/EmbeddingModels/TEIEmbeddingFunction/teiembeddingfunction-teiembeddingfunction"
          }
        ]
      }
    ]
  },
  {
    "type": "category",
    "label": "Rerankers",
    "key": "category:api/python/python/rerankers",
    "items": [
      {
        "type": "category",
        "label": "BGERerankFunction",
        "key": "category:api/python/python/Rerankers/bgererankfunction",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/Rerankers/BGERerankFunction/BGERerankFunction-BGERerankFunction",
            "label": "BGERerankFunction",
            "key": "doc:api/python/python/Rerankers/BGERerankFunction/bgererankfunction-bgererankfunction"
          },
          {
            "type": "doc",
            "id": "api/python/python/Rerankers/BGERerankFunction/BGERerankFunction-__call__",
            "label": "\\\\_\\\\_call\\\\_\\\\_()",
            "key": "doc:api/python/python/Rerankers/BGERerankFunction/bgererankfunction-call"
          }
        ]
      },
      {
        "type": "category",
        "label": "CohereRerankFunction",
        "key": "category:api/python/python/Rerankers/coherererankfunction",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/Rerankers/CohereRerankFunction/CohereRerankFunction-CohereRerankFunction",
            "label": "CohereRerankFunction",
            "key": "doc:api/python/python/Rerankers/CohereRerankFunction/coherererankfunction-coherererankfunction"
          },
          {
            "type": "doc",
            "id": "api/python/python/Rerankers/CohereRerankFunction/CohereRerankFunction-__call__",
            "label": "\\\\_\\\\_call\\\\_\\\\_()",
            "key": "doc:api/python/python/Rerankers/CohereRerankFunction/coherererankfunction-call"
          }
        ]
      },
      {
        "type": "category",
        "label": "CrossEncoderRerankFunction",
        "key": "category:api/python/python/Rerankers/crossencoderrerankfunction",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/Rerankers/CrossEncoderRerankFunction/CrossEncoderRerankFunction-CrossEncoderRerankFunction",
            "label": "CrossEncoderRerankFunction",
            "key": "doc:api/python/python/Rerankers/CrossEncoderRerankFunction/crossencoderrerankfunction-crossencoderrerankfunction"
          },
          {
            "type": "doc",
            "id": "api/python/python/Rerankers/CrossEncoderRerankFunction/CrossEncoderRerankFunction-__call__",
            "label": "\\\\_\\\\_call\\\\_\\\\_()",
            "key": "doc:api/python/python/Rerankers/CrossEncoderRerankFunction/crossencoderrerankfunction-call"
          }
        ]
      },
      {
        "type": "category",
        "label": "JinaRerankFunction",
        "key": "category:api/python/python/Rerankers/jinarerankfunction",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/Rerankers/JinaRerankFunction/JinaRerankFunction-JinaRerankFunction",
            "label": "JinaRerankFunction",
            "key": "doc:api/python/python/Rerankers/JinaRerankFunction/jinarerankfunction-jinarerankfunction"
          },
          {
            "type": "doc",
            "id": "api/python/python/Rerankers/JinaRerankFunction/JinaRerankFunction-__call__",
            "label": "\\\\_\\\\_call\\\\_\\\\_()",
            "key": "doc:api/python/python/Rerankers/JinaRerankFunction/jinarerankfunction-call"
          }
        ]
      },
      {
        "type": "category",
        "label": "VoyageRerankFunction",
        "key": "category:api/python/python/Rerankers/voyagererankfunction",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/Rerankers/VoyageRerankFunction/VoyageRerankFunction-VoyageRerankFunction",
            "label": "VoyageRerankFunction",
            "key": "doc:api/python/python/Rerankers/VoyageRerankFunction/voyagererankfunction-voyagererankfunction"
          },
          {
            "type": "doc",
            "id": "api/python/python/Rerankers/VoyageRerankFunction/VoyageRerankFunction-__call__",
            "label": "\\\\_\\\\_call\\\\_\\\\_()",
            "key": "doc:api/python/python/Rerankers/VoyageRerankFunction/voyagererankfunction-call"
          }
        ]
      },
      {
        "type": "category",
        "label": "TEIRerankFunction",
        "key": "category:api/python/python/Rerankers/teirerankfunction",
        "items": [
          {
            "type": "doc",
            "id": "api/python/python/Rerankers/TEIRerankFunction/TEIRerankFunction-__call__",
            "label": "\\\\_\\\\_call\\\\_\\\\_()",
            "key": "doc:api/python/python/Rerankers/TEIRerankFunction/teirerankfunction-call"
          },
          {
            "type": "doc",
            "id": "api/python/python/Rerankers/TEIRerankFunction/TEIRerankFunction-TEIRerankFunction",
            "label": "TEIRerankFunction",
            "key": "doc:api/python/python/Rerankers/TEIRerankFunction/teirerankfunction-teirerankfunction"
          }
        ]
      }
    ]
  },
  {
    "type": "category",
    "label": "Exceptions",
    "key": "category:api/python/python/exceptions",
    "items": [
      {
        "type": "doc",
        "id": "api/python/python/Exceptions/Exceptions-MilvusException",
        "label": "MilvusException",
        "key": "doc:api/python/python/Exceptions/exceptions-milvusexception"
      }
    ]
  }
]
