'use strict'

// Deterministic example seeding for the cloud-sdk reference.
//
// Reviewed method fragments carry the curated `example` prose. The bootstrap
// uses `defaultMethodExample` to seed a mechanical example for a new upstream
// method so a refresh never produces an example-less page; the refresh lane
// mirrors reviewed examples onto surviving pages and lists the seeded methods
// for curation. The generated examples are plain Python source (without code
// fences) and are validated by the publication-contract suite with Python's
// AST parser, so a template bug fails closed instead of publishing invalid
// code.

const SAMPLE_VALUES = Object.freeze({
  _metadata: 'None',
  access_key: '"YOUR_ACCESS_KEY"',
  actions: '[{"type": "EMAIL", "config": {"recipients": ["ops@example.com"]}}]',
  actor_id: '"actor-xxxxxxxx"',
  after_id: 'None',
  after_seq: 'None',
  alert_rule_id: '"rule-xxxxxxxx"',
  alias_name: '"my_alias"',
  allow_custom_endpoint: 'False',
  anns_field: '"vector"',
  api_key: '"YOUR_PROVIDER_API_KEY"',
  api_key_id: '"key-xxxxxxxx"',
  application_id: '"app-xxxxxxxx"',
  arguments: '["--date", "2026-01-01"]',
  artifact: '"volume://incoming/jobs/example.py"',
  artifact_id: '"artifact-xxxxxxxx"',
  auth_config: '{"api_key": "YOUR_PROVIDER_API_KEY"}',
  auth_type: '"API_KEY"',
  auto_id: 'False',
  auto_suspend: '"5m"',
  autoscaling: '{"cu": {"min": 1, "max": 4}}',
  backup_id: '"backup-xxxxxxxx"',
  backup_type: '"CLUSTER"',
  before_version_no: 'None',
  body: '{"clusterId": "in01-xxxxxxxxxxxxxxxxxxxx", "dbName": "default", "collectionName": "my_collection", "fields": ["vector"], "mode": "OVERWRITE"}',
  bucket_info: '{"bucketName": "my-bucket", "region": "aws-us-west-2"}',
  bucket_name: '"my-bucket"',
  byte_end: 'None',
  byte_start: 'None',
  capability: '"EMBEDDING"',
  cell_execution_id: '"ce-xxxxxxxx"',
  cell_id: '"00000000-0000-0000-0000-000000000001"',
  cell_ids: '["00000000-0000-0000-0000-000000000001"]',
  cell_type: '"code"',
  cells: '[{"cellType": "CODE", "source": "print(\'hello\')"}]',
  channel_options: 'None',
  chunk_size: '65536',
  clear_general_spec: 'False',
  client_engine_version: '"4.2.1"',
  client_python_version: '"3.11"',
  cloud_id: '"aws"',
  cluster_id: '"in01-xxxxxxxxxxxxxxxxxxxx"',
  cluster_name: '"my-cluster"',
  code: '"print(\'hello from the SDK\')"',
  collect_row_limit: '100000',
  collection_name: '"my_collection"',
  collection_status: '"RELEASE"',
  compaction_protection_seconds: '0',
  comparison_method: '"GREATER_THAN"',
  compute_spec_id: '"spec-xxxxxxxx"',
  compute_type: '"GENERAL"',
  concurrency: '5',
  config: '{"api_key": "YOUR_PROVIDER_API_KEY"}',
  continuation_token: 'None',
  created_after: '"2026-01-01T00:00:00Z"',
  created_before: '"2026-01-31T23:59:59Z"',
  created_by: 'None',
  creation_method: 'None',
  credential_id: '"cred-xxxxxxxx"',
  cross_region_copies: '[]',
  cu_size: '8',
  cu_type: '"Performance-optimized"',
  current_page: '1',
  data: '[[0.1, 0.2, 0.3, 0.4]]',
  data_paths: '[["datasets/part-000.parquet"]]',
  db_collections: '[{"dbName": "default", "collectionNames": ["my_collection"]}]',
  db_name: '"default"',
  default_params: '{}',
  description: '"Created from the Python SDK."',
  dest: '"./records.parquet"',
  dest_cluster_id: '"in01-yyyyyyyyyyyyyyyyyyyy"',
  dimension: '1536',
  dimensions: '1536',
  dir: 'True',
  directory: '"exports/backups/"',
  documents: '["Reset your password from Account Settings.", "Download your latest invoice."]',
  driver_cu: '1',
  email: '"user@example.com"',
  enable_cell_tags: 'True',
  enable_progress: 'True',
  enable_row_cap: 'True',
  enabled: 'True',
  encoding_format: '"float"',
  end: '1700000600000',
  end_time: '"2026-01-31T23:59:59Z"',
  endpoint: '"https://in01-xxxxxxxxxxxxxxxxxxxx.serverless.aws-us-west-2.cloud.zilliz.com"',
  endpoint_id: '"ep-xxxxxxxx"',
  endpoint_url: '"https://api.openai.com/v1"',
  exact_path: 'False',
  execution_id: '"nbe-xxxxxxxx"',
  execution_mode: '"BATCH"',
  executor_count: '2',
  executor_cu: '1',
  expected_content_version: '1',
  expected_edit_seq: '1',
  expire_days: '90',
  expire_seconds: '600',
  exposure: '"PRIVATE"',
  external_cred: '{"roleArn": "arn:aws:iam::123456789012:role/zilliz-cmek"}',
  external_source: '"s3://my-bucket/data/"',
  external_spec: '{"format": "parquet"}',
  filter: '"id > 0"',
  fn: 'lambda: "hello from Ray"',
  folder_id: '"folder-xxxxxxxx"',
  force_rebuild: 'False',
  frame_output: 'None',
  frequency: '"1,2,3,4,5"',
  gcp_project_id: '"my-gcp-project"',
  general_spec_id: 'None',
  global_cluster_id: '"gc-xxxxxxxxxxxxxxxxxxxx"',
  global_cluster_name: '"my-global-cluster"',
  granularity: '"PT1M"',
  group_id: '"group-xxxxxxxx"',
  group_name: 'None',
  head_cu: '1',
  headers: '{"x-request-source": "zilliz-sdk"}',
  id: '[1, 2, 3]',
  id_type: '"Int64"',
  idempotency_key: '"00000000-0000-0000-0000-000000000000"',
  if_none_match: 'None',
  include_interactive: 'True',
  include_subfolders: 'True',
  include_system: 'False',
  index_name: '"my_index"',
  index_params: '[{"field_name": "vector", "index_type": "AUTOINDEX", "metric_type": "COSINE"}]',
  inner_call: 'False',
  input: '{"type": "volume", "volumeName": "incoming", "paths": ["datasets/base/"], "format": "parquet", "primaryKeyField": "id", "vectorField": "vector"}',
  input_type: '"search_query"',
  insecure: 'False',
  integration_id: '"integration-xxxxxxxx"',
  interrupt: 'True',
  invoice_id: '"invoice-xxxxxxxx"',
  job_id: '"job-xxxxxxxx"',
  job_only: 'False',
  job_parameters: '{"run_date": "2026-01-01"}',
  keep_by: '"createdAt:max"',
  keep_warm: '{"schedules": [{"cron": "0 8 * * *", "duration": "1h"}]}',
  key_identifier: '"arn:aws:kms:us-west-2:123456789012:key/00000000-0000-0000-0000-000000000000"',
  keyword: '"error"',
  kind: '"JOB"',
  labels: '{"env": "production"}',
  last_event_id: 'None',
  level: '"WARNING"',
  limit: '10',
  main_class: '"com.example.MySparkJob"',
  max_concurrent_runs: '2',
  max_query_node_cu: '8',
  max_query_node_replicas: '2',
  max_queue_size: '10',
  max_retries: '3',
  max_tokens: '256',
  max_transient_unavailable: '3',
  messages: '[{"role": "user", "content": "Summarize how On-Demand Kite works."}]',
  metric: '"CPU_CORES"',
  metric_name: '"cpu_usage"',
  metric_queries: '[{"name": "REQ_SEARCH_COUNT"}]',
  metric_type: '"COSINE"',
  metric_unit: '"percent"',
  metrics: '["CPU_CORES", "MEMORY_BYTES"]',
  mode: '"OWN_KEY"',
  model: '"openai/text-embedding-3-small"',
  model_name: '"my-model-endpoint"',
  name: '"my-resource"',
  new_collection_name: '"renamed_collection"',
  new_db_name: '"analytics"',
  new_password: '"N3wS3cretPassw0rd!"',
  new_primary_cluster_id: '"in01-yyyyyyyyyyyyyyyyyyyy"',
  node_id: '"node-xxxxxxxx"',
  notebook_id: '"nb-xxxxxxxx"',
  notebook_version_id: '"nbv-xxxxxxxx"',
  num_clusters: '8',
  num_cpus: '0',
  object_key: '"exports/backups/backup.json"',
  object_url: '"s3://my-bucket/data/part-000.parquet"',
  object_urls: '[["s3://my-bucket/data/part-000.parquet"]]',
  on_bytes: 'None',
  on_demand: 'False',
  on_stage: 'lambda status: print(status)',
  operations: '[{"op": "UPDATE", "cellId": "00000000-0000-0000-0000-000000000001", "source": "print(\'updated\')"}]',
  options: '{}',
  org_id: 'None',
  org_role_id: 'None',
  outer_user_id: '"123456789012"',
  output: '{"type": "volume", "volumeName": "incoming", "path": "results/v1/", "format": "parquet", "writeMode": "ERROR_IF_EXISTS"}',
  output_fields: '["text"]',
  output_mode: '"map"',
  output_with_features: 'False',
  overwrite: 'True',
  owner_type: '"NOTEBOOK"',
  page: '1',
  page_size: '10',
  page_token: 'None',
  params: '{"env": "prod"}',
  parent_folder_id: '"folder-xxxxxxxx"',
  parent_task_id: 'None',
  part_size: '0',
  partition_name: '"my_partition"',
  partition_names: '["my_partition"]',
  password: '"S3cretPassw0rd!"',
  path: '"datasets/v1/"',
  paused: 'False',
  period: '"PT1H"',
  pipeline_id: '"pl-xxxxxxxx"',
  plan: '"Standard"',
  pod: 'None',
  policies: '[{"resourceType": "project", "resources": ["*"], "privileges": ["view"]}]',
  policy: '"skip-if-same-size"',
  position: '1',
  prefix: '"samples/"',
  primary_cluster: '{"clusterName": "primary", "regionId": "aws-us-west-2", "replica": 1}',
  primary_field_name: '"id"',
  primary_key_field: '"id"',
  privilege: '"CollectionReadOnly"',
  project_assignments: '[{"projectId": "proj-xxxxxxxxxxxxxxxxxxxx", "roleIds": ["role-xxxxxxxx"]}]',
  project_id: '"proj-xxxxxxxxxxxxxxxxxxxx"',
  project_name: '"my-project"',
  project_role_ids: '["role-xxxxxxxx"]',
  properties: '{"database.maxCollections": "100"}',
  provider: '"openai"',
  public_address_enabled: 'True',
  query: '"How do I reset my password?"',
  quartz_cron_expression: '"0 8 * * * ?"',
  queue_enabled: 'False',
  range: '"7d"',
  ray_init_kwargs: '{}',
  ray_job_id: '"rayjob-xxxxxxxx"',
  reconnect_grace_period: '86400',
  recursive: 'False',
  region_id: '"aws-us-west-2"',
  region_ids: '["aws-us-west-2"]',
  relative_path: '"samples/records.parquet"',
  remote_path: '"datasets/v1"',
  repeat_interval_seconds: '300',
  replica: '1',
  request_id: '"req-xxxxxxxx"',
  request_timeout: 'None',
  requested_after: '"2026-01-01T00:00:00Z"',
  requested_before: '"2026-01-31T23:59:59Z"',
  rerank: '{"strategy": "rrf", "params": {"k": 60}}',
  resource_size: '"MEDIUM"',
  restore_version_policy: '"LATEST"',
  retention_days: '7',
  retry_interval: '5.0',
  return_documents: 'True',
  role: '"driver"',
  role_id: '"role-xxxxxxxx"',
  role_name: '"my-role"',
  role_type: '"project"',
  root_certificates: 'None',
  rpm_limit: '60',
  rpc_timeout: '30.0',
  rule_name: '"high-cpu"',
  run_as_principal_id: '"user-xxxxxxxx"',
  run_id: '"run-xxxxxxxx"',
  run_timeout_minutes: '60',
  sample: 'False',
  schedule_id: '"sch-xxxxxxxx"',
  schema: '{"auto_id": False, "enable_dynamic_field": True, "fields": [{"name": "id", "dtype": "Int64", "is_primary": True}, {"name": "vector", "dtype": "FloatVector", "dim": 4}], "collection_name": "my_collection"}',
  search: '[{"data": [[0.1, 0.2, 0.3, 0.4]], "anns_field": "vector", "params": {"metric_type": "COSINE"}}]',
  search_params: '{"metric_type": "COSINE", "params": {"nprobe": 10}}',
  secondary_clusters: '[{"clusterName": "secondary", "regionId": "aws-eu-central-1", "replica": 1}]',
  secret_id: '"sec-xxxxxxxx"',
  secret_ids: '["sec-xxxxxxxx"]',
  secret_key: '"YOUR_SECRET_KEY"',
  send_resolved: 'True',
  service_account_id: '"sa-xxxxxxxx"',
  session_id: '"session-xxxxxxxx"',
  session_tags: '[]',
  similarity_threshold: '0.9',
  snapshot_metadata_uri: '"s3://my-bucket/snapshots/metadata.json"',
  snapshot_name: '"my_snapshot"',
  source: '"./local_datasets"',
  source_collection_name: '"my_collection"',
  source_db_name: '"default"',
  spark_application_id: '"app-xxxxxxxx"',
  spark_conf: '{"spark.sql.shuffle.partitions": "8"}',
  stage_attempt: '1',
  stage_id: '1',
  stage_name: '"initial"',
  start: '1700000000000',
  start_time: '"2026-01-01T00:00:00Z"',
  state: 'None',
  states: '["SUCCEEDED"]',
  status: '"ACTIVE"',
  step_seconds: '60',
  storage_endpoint_override: 'None',
  storage_integration_id: '"integration-xxxxxxxx"',
  submitted_by_me: 'False',
  tags: '["production"]',
  target: 'None',
  target_collection_name: '"restored_collection"',
  target_db_name: '"default"',
  target_dedup_rate: '0.95',
  target_instance_ids: '["in01-xxxxxxxxxxxxxxxxxxxx"]',
  temperature: '0.2',
  texts: '["Zilliz Cloud manages scalable vector search."]',
  threshold: '"80"',
  timeout_seconds: '3600',
  timezone_id: '"UTC"',
  to_root: 'False',
  token: '"user:password"',
  top_k: '10',
  top_n: '3',
  tpm_limit: '60000',
  trigger_type: '"MANUAL"',
  type: '"SPARK"',
  upstream_model: '"text-embedding-3-small"',
  user_id: '"user-xxxxxxxx"',
  user_name: '"my_user"',
  value: '"my-secret-value"',
  variable_id: '"var-xxxxxxxx"',
  vector_field: '"vector"',
  vector_field_name: '"vector"',
  vendor_region: '"us-east-1"',
  version: '{"version": "2.6"}',
  version_id: '"nbv-xxxxxxxx"',
  volume_name: '"incoming"',
  wait: 'True',
  window_hours: '24',
  window_size: '"5"',
  worker_count: '2',
  worker_cu: '1',
  worker_id: '"worker-xxxxxxxx"',
})

// Method-specific sample values where a shared parameter name means something
// different (or needs a more useful value) on one operation.
const METHOD_VALUES = Object.freeze({
  'alerts#create_alert_rule:metric_name': '"cpu_usage"',
  'alerts#update_alert_rule:metric_name': '"cpu_usage"',
  'billing.usage#query_usage:start': '"2026-01-01T00:00:00Z"',
  'billing.usage#query_usage:end': '"2026-01-07T00:00:00Z"',
  'clusters#create_dedicated:cu_type': '"Performance-optimized"',
  'clusters#create_dedicated:plan': '"Standard"',
  'global_clusters#create_global_cluster:primary_cluster': '{"clusterName": "primary", "regionId": "aws-us-west-2", "replica": 1}',
  'global_clusters#convert_global_cluster:secondary_clusters': '[{"clusterName": "secondary", "regionId": "aws-eu-central-1", "replica": 1}]',
  'metrics#query_metric:start': '"2026-01-01T00:00:00Z"',
  'metrics#query_metric:end': '"2026-01-01T01:00:00Z"',
  'milvus.vectors#insert:data': '[{"id": 1, "vector": [0.1, 0.2, 0.3, 0.4], "text": "hello"}]',
  'milvus.vectors#upsert:data': '[{"id": 1, "vector": [0.1, 0.2, 0.3, 0.4], "text": "hello"}]',
  'milvus.vectors#search:data': '[[0.1, 0.2, 0.3, 0.4]]',
  'models#embed:texts': '["Zilliz Cloud manages scalable vector search."]',
  'models#embed:model': '"openai/text-embedding-3-small"',
  'models#rerank:query': '"How do I reset my password?"',
  'models#rerank:model': '"voyage/rerank-2.5"',
  'models#chat:messages': '[{"role": "user", "content": "Summarize how On-Demand Kite works."}]',
  'models#chat:model': '"openai/gpt-4o-mini"',
  'models#probe:upstream_model': '"text-embedding-3-small"',
  'models#discover:provider': '"openai"',
  'models.credentials#create:provider': '"openai"',
  'models.endpoints#create:provider': '"openai"',
  'models.endpoints#create:upstream_model': '"text-embedding-3-small"',
  'models.endpoints#create:model_name': '"my-embedding-endpoint"',
  'models.integrations#create_model_integration:provider': '"openai"',
  'models.integrations#create_model_integration:config': '{"api_key": "YOUR_PROVIDER_API_KEY"}',
  'models.integrations#validate_model_integration:provider': '"openai"',
  'models.integrations#validate_model_integration:config': '{"api_key": "YOUR_PROVIDER_API_KEY"}',
  'notebooks#add_cell:code': '"print(\'hello from the SDK\')"',
  'notebooks#update_cell:code': '"print(\'updated\')"',
  'notebooks#move_cell:position': '1',
  'notebooks#list_spark_history:kind': '"JOB"',
  'notebooks#get_spark_history_details:kind': '"JOB"',
  'notebooks#iter_spark_history_details:kind': '"JOB"',
  'notebooks#list_spark_application_history:kind': '"JOB"',
  'notebooks#get_spark_application_history_details:kind': '"JOB"',
  'notebooks#iter_spark_application_history_details:kind': '"JOB"',
  'notebooks#get_spark_execution_metrics:metric': '"CPU_CORES"',
  'notebooks#get_spark_execution_metrics_bundle:metrics': '["CPU_CORES", "MEMORY_BYTES"]',
  'notebooks#get_ray_cluster_metrics:metric': '"CPU_CORES"',
  'notebooks#get_ray_cluster_metrics_bundle:metrics': '["CPU_CORES", "MEMORY_BYTES"]',
  'notebooks#get_spark_application_metrics:metric': '"CPU_CORES"',
  'notebooks#get_spark_application_metrics_bundle:metrics': '["CPU_CORES", "MEMORY_BYTES"]',
  'pipelines#create:run_timeout_minutes': '60',
  'spark.jobs#create_exact_search_job:query': '{"volumeName": "incoming", "paths": ["queries/"], "format": "parquet", "primaryKeyField": "id", "vectorField": "vector", "metric": "COSINE", "topK": 10}',
  'spark.jobs#create_exact_search_job:input': '{"type": "volume", "volumeName": "incoming", "paths": ["datasets/base/"], "format": "parquet", "primaryKeyField": "id", "vectorField": "vector"}',
  'spark.jobs#create_exact_search_job:output': '{"type": "volume", "volumeName": "incoming", "path": "results/v1/", "format": "parquet", "writeMode": "ERROR_IF_EXISTS"}',
  'spark.jobs#create_spark_anomaly_detection_job:metric': '"COSINE"',
  'spark.jobs#create_spark_vector_deduplicate_job:metric': '"COSINE"',
  'spark.jobs#create_spark_kmeans_job:metric': '"L2"',
  'spark.jobs#submit_kmeans:metric': '"L2"',
  'spark.jobs#submit_pyspark:artifact': '"volume://incoming/jobs/example.py"',
  'spark.jobs#submit_jar:artifact': '"volume://incoming/jobs/example.jar"',
  'spark.jobs#create_spark_py_spark_job:artifact': '{"volumeName": "incoming", "path": "jobs/example.py"}',
  'spark.jobs#create_spark_jar_job:artifact': '{"volumeName": "incoming", "path": "jobs/example.jar"}',
  'spark.jobs#create_spark_jar_job:main_class': '"com.example.MySparkJob"',
  'volumes#upload:source': '"./local_datasets"',
  'volumes#upload:remote_path': '"datasets/v1"',
  'volumes#download:remote_path': '"samples/records.parquet"',
  'volumes#download:dest': '"./records.parquet"',
  'volumes#delete_files:prefix': '"samples/"',
  'volumes#delete_files:dir': 'True',
  'volumes#delete_volume_files:prefix': '"samples/"',
  'volumes#delete_volume_files:dir': 'True',
  'volumes#arrow_fs:prefix': '"samples/"',
  'volumes#presign_volume_read:relative_path': '"samples/records.parquet"',
  'volumes#presign_read:relative_path': '"samples/records.parquet"',
  'volumes#get_read_url:relative_path': '"samples/records.parquet"',
  'volumes#read_bytes:relative_path': '"samples/records.parquet"',
})

const SHOWCASE_OPTIONAL = new Set(['page_size', 'limit', 'expire_seconds', 'wait', 'range'])

function pyString(value) {
  return JSON.stringify(String(value))
}

function fallbackValue(param) {
  const annotation = param.annotation || ''
  if (/Mapping|dict\[/u.test(annotation)) return '{}'
  if (/Sequence|list\[|tuple\[/u.test(annotation)) return '[]'
  if (annotation === 'bool' || annotation === 'bool | None') return 'False'
  if (annotation === 'int' || annotation === 'int | None') return '1'
  if (annotation === 'float' || annotation === 'float | None') return '1.0'
  if (annotation === 'bytes' || annotation === 'bytes | None') return 'b""'
  if (annotation === 'str' || annotation === 'str | None') return '""'
  return 'None'
}

function valueFor(param, method) {
  const key = `${method.mount}#${method.name}:${param.name}`
  if (Object.hasOwn(METHOD_VALUES, key)) return METHOD_VALUES[key]
  if (Object.hasOwn(SAMPLE_VALUES, param.name)) return SAMPLE_VALUES[param.name]
  return fallbackValue(param)
}

function isStreaming(method) {
  return method.name.startsWith('stream_')
}

function isIterMethod(method) {
  return method.name.startsWith('iter_') || method.name === 'iter' || ((method.returns || '').startsWith('Iterator[') && method.name !== 'cluster')
}

function formatCall(target, args) {
  if (args.length === 0) return `${target}()`
  const rendered = args.map(([name, value]) => `${name}=${value}`)
  const single = `${target}(${rendered.join(', ')})`
  if (rendered.length === 1 && single.length <= 88) return single
  return `${target}(\n${rendered.map(entry => `    ${entry},`).join('\n')}\n)`
}

function defaultMethodExample(method) {
  const visible = (method.params || []).filter(param => !param.plumbing && !param.variadic)
  const args = []
  for (const param of visible) {
    if (param.required || SHOWCASE_OPTIONAL.has(param.name)) {
      args.push([param.name, valueFor(param, method)])
    }
  }
  const call = `client.${method.mount}.${method.name}`
  const invocation = formatCall(call, args)
  const iter = isIterMethod(method)
  const streaming = !iter && isStreaming(method)
  let body
  if (iter || streaming) {
    const loopVar = streaming ? 'event' : 'item'
    body = `for ${loopVar} in ${invocation}:\n    print(${loopVar})`
  } else if (!method.returns || method.returns === 'None') {
    body = invocation
  } else {
    body = `result = ${invocation}`
  }
  const indented = body.split('\n').map(line => `    ${line}`).join('\n')
  return `from zilliz_sdk import ZillizCloudClient\n\nwith ZillizCloudClient() as client:\n${indented}`
}

// ---------------------------------------------------------------------------
// Python AST example checking
//
// The publication contract parses every committed example with the BASE
// checker below (moved here verbatim from cloudSdkGen.test.js so both callers
// share one source). The AGENT checker adds the strict addendum for
// agent-proposed examples (plan 2026-12-19 §4.4): house import shape, exactly
// one keyword-only target call with every required parameter, an allowlist
// for every other call, credential-shaped literals rejected unless they use
// the YOUR_* / seed placeholder shapes, iterators inside a for loop, and
// hard line/length caps. The committed tree is NOT held to the strict gate;
// only the agent stage runs it.

const EXAMPLE_CHECKER_SOURCE = `
import ast, json, sys
cases = json.load(sys.stdin)
bad = []
for case in cases:
    try:
        tree = ast.parse(case["example"])
    except SyntaxError as error:
        bad.append(f"{case['key']}: syntax {error.msg} at line {error.lineno}")
        continue
    allowed = set(case["allowed"])
    mount, name = case["key"].split("#", 1)
    expected = mount.split(".") + [name]
    for node in ast.walk(tree):
        if not isinstance(node, ast.Call):
            continue
        parts = []
        current = node.func
        while isinstance(current, ast.Attribute):
            parts.append(current.attr)
            current = current.value
        if not (isinstance(current, ast.Name) and current.id == "client"):
            continue
        parts = list(reversed(parts))
        if parts != expected:
            continue
        for keyword in node.keywords:
            if keyword.arg is None:
                continue
            if keyword.arg not in allowed and not case["hasKwargs"]:
                bad.append(f"{case['key']}: unexpected keyword {keyword.arg}")
if bad:
    print("\\n".join(bad))
    sys.exit(1)
`

const AGENT_EXAMPLE_CHECKER_SOURCE = `
import ast, json, re, sys
cases = json.load(sys.stdin)
bad = []
ALLOWED_BUILTINS = {"print","len","str","int","float","bool","list","dict","tuple","set","range","enumerate","zip","sorted","sum","min","max"}
FORBIDDEN = {"open","exec","eval","compile","__import__","input","exit","quit","globals","locals","getattr","setattr"}
def subtree_contains(root, needle):
    for node in ast.walk(root):
        if node is needle:
            return True
    return False
for case in cases:
    key = case["key"]
    example = case["example"]
    if len(example.splitlines()) > 25:
        bad.append(f"{key}: more than 25 lines")
        continue
    if len(example) > 1500:
        bad.append(f"{key}: longer than 1500 characters")
        continue
    if "\`" in example or "\\t" in example:
        bad.append(f"{key}: backtick or tab in example")
        continue
    try:
        tree = ast.parse(example)
    except SyntaxError as error:
        bad.append(f"{key}: syntax {error.msg} at line {error.lineno}")
        continue
    body = tree.body
    if not body or not isinstance(body[0], ast.ImportFrom) or body[0].module != "zilliz_sdk" or [alias.name for alias in body[0].names] != ["ZillizCloudClient"]:
        bad.append(f"{key}: first statement must be 'from zilliz_sdk import ZillizCloudClient'")
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            bad.append(f"{key}: plain import is not allowed")
        if isinstance(node, ast.ImportFrom) and node.module != "zilliz_sdk":
            bad.append(f"{key}: import of {node.module} is not allowed")
        if isinstance(node, ast.Constant) and isinstance(node.value, str):
            value = node.value
            if "YOUR_" in value or "xxxx" in value:
                continue
            if re.match(r"sk-[A-Za-z0-9]{8,}", value) or value.startswith("AKIA") or "-----BEGIN" in value:
                bad.append(f"{key}: credential-shaped literal")
                continue
            if len(value) > 32 and (re.fullmatch(r"[0-9a-fA-F]+", value) or re.fullmatch(r"[A-Za-z0-9+/]{40,}={0,2}", value)):
                bad.append(f"{key}: credential-shaped literal")
    target_parts = case["target"].split(".")
    target_calls = []
    for node in ast.walk(tree):
        if not isinstance(node, ast.Call):
            continue
        parts = []
        current = node.func
        while isinstance(current, ast.Attribute):
            parts.append(current.attr)
            current = current.value
        if isinstance(current, ast.Name) and current.id == "client" and list(reversed(parts)) == target_parts:
            target_calls.append(node)
            continue
        name = node.func.id if isinstance(node.func, ast.Name) else (node.func.attr if isinstance(node.func, ast.Attribute) else None)
        if name == "ZillizCloudClient":
            for keyword in node.keywords:
                if keyword.arg in ("api_key", "token", "password", "secret"):
                    literal = keyword.value
                    if isinstance(literal, ast.Constant) and isinstance(literal.value, str) and not literal.value.startswith("YOUR_"):
                        bad.append(f"{key}: credential keyword {keyword.arg} must use a YOUR_ placeholder")
            continue
        if name in ALLOWED_BUILTINS:
            continue
        if name in FORBIDDEN:
            bad.append(f"{key}: forbidden call {name}")
            continue
        bad.append(f"{key}: unexpected call {name}")
    if len(target_calls) != 1:
        bad.append(f"{key}: expected exactly one call to client.{case['target']}, found {len(target_calls)}")
        continue
    call = target_calls[0]
    if call.args:
        bad.append(f"{key}: target call must use keyword arguments only")
    allowed = set(case["allowed"])
    required = set(case.get("required", []))
    provided = set()
    for keyword in call.keywords:
        if keyword.arg is None:
            bad.append(f"{key}: ** splat in target call")
            continue
        provided.add(keyword.arg)
        if keyword.arg not in allowed and not case.get("hasVariadic", False):
            bad.append(f"{key}: unexpected keyword {keyword.arg}")
    missing = required - provided
    if missing:
        bad.append(f"{key}: missing required parameter(s) {', '.join(sorted(missing))}")
    if case.get("iterLike", False) and not any(isinstance(node, ast.For) and subtree_contains(node.iter, call) for node in ast.walk(tree)):
        bad.append(f"{key}: iterator target must be iterated in a for loop")
if bad:
    print("\\n".join(bad))
    sys.exit(1)
`

function checkExamples({cases, pythonBin = 'python3', strict = false}) {
  const {spawnSync} = require('node:child_process')
  return spawnSync(pythonBin, ['-c', strict ? AGENT_EXAMPLE_CHECKER_SOURCE : EXAMPLE_CHECKER_SOURCE], {
    encoding: 'utf8',
    input: JSON.stringify(cases),
  })
}

module.exports = {
  defaultMethodExample,
  formatCall,
  valueFor,
  checkExamples,
  EXAMPLE_CHECKER_SOURCE,
  AGENT_EXAMPLE_CHECKER_SOURCE,
  SAMPLE_VALUES,
  METHOD_VALUES,
}
