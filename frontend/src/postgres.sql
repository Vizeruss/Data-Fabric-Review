SELECT jsonb_pretty(jsonb_agg(jsonb_build_object(
  'schema', c.table_schema, 'table', c.table_name, 'column', c.column_name,
  'type', c.data_type, 'nullable', c.is_nullable = 'YES',
  'max_length', c.character_maximum_length,
  'primary_key', keys.pk, 'unique', keys.uq, 'composite', keys.composite,
  'references', keys.ref
) ORDER BY c.table_schema, c.table_name, c.ordinal_position)) AS schema
FROM information_schema.columns c
JOIN pg_namespace n ON n.nspname = c.table_schema
JOIN pg_class t ON t.relnamespace = n.oid AND t.relname = c.table_name
JOIN pg_attribute a ON a.attrelid = t.oid AND a.attname = c.column_name
LEFT JOIN LATERAL (
  SELECT bool_or(k.contype = 'p') AS pk, bool_or(k.contype = 'u') AS uq,
         bool_or(cardinality(k.conkey) > 1) OR count(*) FILTER (WHERE k.contype='f') > 1 AS composite,
         (jsonb_agg(jsonb_build_object('schema', rn.nspname, 'table', rt.relname, 'column', ra.attname))
           FILTER (WHERE k.contype='f'))->0 AS ref
  FROM pg_constraint k
  LEFT JOIN pg_class rt ON rt.oid = k.confrelid
  LEFT JOIN pg_namespace rn ON rn.oid = rt.relnamespace
  LEFT JOIN pg_attribute ra ON ra.attrelid = rt.oid AND ra.attnum = k.confkey[1]
  WHERE k.conrelid = t.oid AND a.attnum = ANY(k.conkey) AND k.contype IN ('p','u','f')
) keys ON TRUE
WHERE t.relkind IN ('r','p') AND c.table_schema = current_schema();
