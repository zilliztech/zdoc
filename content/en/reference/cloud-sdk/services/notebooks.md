---
title: "notebooks | Cloud"
slug: /cloud-sdk/services/notebooks
sidebar_label: "notebooks"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Region-scoped Notebook client providing cell editing, version management, and execution helpers. | Cloud"
sidebar_position: 174
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# notebooks

Region-scoped Notebook client providing cell editing, version management, and execution helpers.

NotebooksClient provides region-scoped Notebook workflows, including cell editing, version management, and execution helpers.

## Client\{#client}

```python
zilliz_sdk.control.notebooks.NotebooksClient
```

- Client: `NotebooksClient` — `client.notebooks`
- Region control plane

## Methods\{#methods}
- [`add_cell()`](./notebooks/add_cell.md)
- [`cancel_notebook_execution()`](./notebooks/cancel_notebook_execution.md)
- [`clone()`](./notebooks/clone.md)
- [`clone_notebook()`](./notebooks/clone_notebook.md)
- [`create_notebook()`](./notebooks/create_notebook.md)
- [`create_notebook_folder()`](./notebooks/create_notebook_folder.md)
- [`create_notebook_secret()`](./notebooks/create_notebook_secret.md)
- [`create_notebook_variable()`](./notebooks/create_notebook_variable.md)
- [`delete_cell()`](./notebooks/delete_cell.md)
- [`delete_notebook()`](./notebooks/delete_notebook.md)
- [`delete_notebook_folder()`](./notebooks/delete_notebook_folder.md)
- [`delete_notebook_secret()`](./notebooks/delete_notebook_secret.md)
- [`delete_notebook_variable()`](./notebooks/delete_notebook_variable.md)
- [`get_cell_artifact()`](./notebooks/get_cell_artifact.md)
- [`get_cell_output()`](./notebooks/get_cell_output.md)
- [`get_cell_ray_progress()`](./notebooks/get_cell_ray_progress.md)
- [`get_cell_spark_progress()`](./notebooks/get_cell_spark_progress.md)
- [`get_draft_dependencies()`](./notebooks/get_draft_dependencies.md)
- [`get_notebook()`](./notebooks/get_notebook.md)
- [`get_notebook_cell_artifact()`](./notebooks/get_notebook_cell_artifact.md)
- [`get_notebook_cell_output()`](./notebooks/get_notebook_cell_output.md)
- [`get_notebook_dependencies()`](./notebooks/get_notebook_dependencies.md)
- [`get_notebook_execution()`](./notebooks/get_notebook_execution.md)
- [`get_notebook_folder()`](./notebooks/get_notebook_folder.md)
- [`get_notebook_resources()`](./notebooks/get_notebook_resources.md)
- [`get_notebook_version()`](./notebooks/get_notebook_version.md)
- [`get_ray_cluster()`](./notebooks/get_ray_cluster.md)
- [`get_ray_cluster_jobs()`](./notebooks/get_ray_cluster_jobs.md)
- [`get_ray_cluster_logs()`](./notebooks/get_ray_cluster_logs.md)
- [`get_ray_cluster_metrics()`](./notebooks/get_ray_cluster_metrics.md)
- [`get_ray_cluster_metrics_bundle()`](./notebooks/get_ray_cluster_metrics_bundle.md)
- [`get_spark_application()`](./notebooks/get_spark_application.md)
- [`get_spark_application_history_details()`](./notebooks/get_spark_application_history_details.md)
- [`get_spark_application_history_overview()`](./notebooks/get_spark_application_history_overview.md)
- [`get_spark_application_logs()`](./notebooks/get_spark_application_logs.md)
- [`get_spark_application_metrics()`](./notebooks/get_spark_application_metrics.md)
- [`get_spark_application_metrics_bundle()`](./notebooks/get_spark_application_metrics_bundle.md)
- [`get_spark_application_stage_summary()`](./notebooks/get_spark_application_stage_summary.md)
- [`get_spark_execution_logs()`](./notebooks/get_spark_execution_logs.md)
- [`get_spark_execution_metrics()`](./notebooks/get_spark_execution_metrics.md)
- [`get_spark_execution_metrics_bundle()`](./notebooks/get_spark_execution_metrics_bundle.md)
- [`get_spark_history_details()`](./notebooks/get_spark_history_details.md)
- [`get_spark_history_overview()`](./notebooks/get_spark_history_overview.md)
- [`iter_notebook_folders()`](./notebooks/iter_notebook_folders.md)
- [`iter_notebook_secrets()`](./notebooks/iter_notebook_secrets.md)
- [`iter_notebook_variables()`](./notebooks/iter_notebook_variables.md)
- [`iter_notebook_versions()`](./notebooks/iter_notebook_versions.md)
- [`iter_notebooks()`](./notebooks/iter_notebooks.md)
- [`iter_ray_cluster_actors()`](./notebooks/iter_ray_cluster_actors.md)
- [`iter_ray_cluster_tasks()`](./notebooks/iter_ray_cluster_tasks.md)
- [`iter_ray_cluster_workers()`](./notebooks/iter_ray_cluster_workers.md)
- [`iter_ray_clusters()`](./notebooks/iter_ray_clusters.md)
- [`iter_spark_application_history_details()`](./notebooks/iter_spark_application_history_details.md)
- [`iter_spark_applications()`](./notebooks/iter_spark_applications.md)
- [`iter_spark_history_details()`](./notebooks/iter_spark_history_details.md)
- [`list_notebook_compute_specs()`](./notebooks/list_notebook_compute_specs.md)
- [`list_notebook_folders()`](./notebooks/list_notebook_folders.md)
- [`list_notebook_secret_bindings()`](./notebooks/list_notebook_secret_bindings.md)
- [`list_notebook_secrets()`](./notebooks/list_notebook_secrets.md)
- [`list_notebook_variables()`](./notebooks/list_notebook_variables.md)
- [`list_notebook_versions()`](./notebooks/list_notebook_versions.md)
- [`list_notebooks()`](./notebooks/list_notebooks.md)
- [`list_ray_cluster_actors()`](./notebooks/list_ray_cluster_actors.md)
- [`list_ray_cluster_nodes()`](./notebooks/list_ray_cluster_nodes.md)
- [`list_ray_cluster_placement_groups()`](./notebooks/list_ray_cluster_placement_groups.md)
- [`list_ray_cluster_tasks()`](./notebooks/list_ray_cluster_tasks.md)
- [`list_ray_cluster_workers()`](./notebooks/list_ray_cluster_workers.md)
- [`list_ray_clusters()`](./notebooks/list_ray_clusters.md)
- [`list_spark_application_history()`](./notebooks/list_spark_application_history.md)
- [`list_spark_applications()`](./notebooks/list_spark_applications.md)
- [`list_spark_history()`](./notebooks/list_spark_history.md)
- [`list_specs()`](./notebooks/list_specs.md)
- [`move_cell()`](./notebooks/move_cell.md)
- [`move_notebook()`](./notebooks/move_notebook.md)
- [`move_notebook_folder()`](./notebooks/move_notebook_folder.md)
- [`patch_notebook()`](./notebooks/patch_notebook.md)
- [`rename_notebook()`](./notebooks/rename_notebook.md)
- [`rename_notebook_folder()`](./notebooks/rename_notebook_folder.md)
- [`replace_notebook_secret_bindings()`](./notebooks/replace_notebook_secret_bindings.md)
- [`restore_notebook_version()`](./notebooks/restore_notebook_version.md)
- [`restore_version()`](./notebooks/restore_version.md)
- [`rotate_notebook_secret()`](./notebooks/rotate_notebook_secret.md)
- [`run_cells()`](./notebooks/run_cells.md)
- [`save_notebook_version()`](./notebooks/save_notebook_version.md)
- [`save_version()`](./notebooks/save_version.md)
- [`set_spec()`](./notebooks/set_spec.md)
- [`stream_execution()`](./notebooks/stream_execution.md)
- [`stream_notebook_execution()`](./notebooks/stream_notebook_execution.md)
- [`submit_notebook_execution()`](./notebooks/submit_notebook_execution.md)
- [`update_cell()`](./notebooks/update_cell.md)
- [`update_notebook_compute_spec()`](./notebooks/update_notebook_compute_spec.md)
- [`update_notebook_variable()`](./notebooks/update_notebook_variable.md)
- [`update_notebook_secret_binding()`](./notebooks/update_notebook_secret_binding.md)
