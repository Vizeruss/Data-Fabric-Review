WITH cols AS (
  SELECT t.name AS tbl, c.*
  FROM pragma_table_list AS t JOIN pragma_table_xinfo(t.name, 'main') AS c
  WHERE t.schema = 'main' AND t.type = 'table' AND t.name NOT GLOB 'sqlite_*'
  ORDER BY t.name, c.cid
)
SELECT json_group_array(json_object(
  'schema', 'main', 'table', c.tbl, 'column', c.name, 'type', c.type,
  'nullable', json(CASE WHEN c."notnull" OR c.pk THEN 'false' ELSE 'true' END),
  'primary_key', json(CASE WHEN c.pk THEN 'true' ELSE 'false' END),
  'unique', json(CASE WHEN EXISTS (
    SELECT 1 FROM pragma_index_list(c.tbl, 'main') i
    JOIN pragma_index_info(i.name, 'main') x
    WHERE i."unique" AND NOT i.partial AND x.cid = c.cid
      AND (SELECT count(*) FROM pragma_index_info(i.name, 'main')) = 1
  ) THEN 'true' ELSE 'false' END),
  'composite', json(CASE WHEN
    (c.pk AND (SELECT count(*) FROM cols WHERE tbl=c.tbl AND pk>0)>1)
    OR EXISTS (SELECT 1 FROM pragma_index_list(c.tbl, 'main') i
      JOIN pragma_index_info(i.name, 'main') x
      WHERE i."unique" AND x.cid=c.cid
        AND (SELECT count(*) FROM pragma_index_info(i.name, 'main'))>1)
    OR (SELECT count(*) FROM pragma_foreign_key_list(c.tbl, 'main') f
        WHERE f."from"=c.name COLLATE NOCASE)>1
    OR EXISTS (SELECT 1 FROM pragma_foreign_key_list(c.tbl, 'main') f WHERE f.seq>0)
    THEN 'true' ELSE 'false' END),
  'references', json((
    SELECT json_object('table', coalesce(p.tbl, f."table"), 'column', coalesce(p.name, f."to"))
    FROM pragma_foreign_key_list(c.tbl, 'main') f
    LEFT JOIN cols p ON p.tbl=f."table" COLLATE NOCASE
      AND (p.name=f."to" COLLATE NOCASE OR (f."to" IS NULL AND p.pk=1))
    WHERE f."from"=c.name COLLATE NOCASE
  ))
)) AS schema
FROM cols c;
