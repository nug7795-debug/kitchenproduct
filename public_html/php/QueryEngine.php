<?php

declare(strict_types=1);

class QueryEngine
{
    private const ALLOWED_TABLES = [
        'categories',
        'products',
        'product_images',
        'product_variants',
        'banners',
        'reviews',
        'coupons',
        'profiles',
        'addresses',
        'orders',
        'order_items',
        'payments',
        'settings',
        'otp_logs',
        'media_files',
    ];

    private const BOOLEAN_COLS = [
        'is_active',
        'is_featured',
        'is_new_arrival',
        'is_best_seller',
        'is_limited_time_deal',
        'is_trending',
        'upi_eligible',
        'is_approved',
        'is_default',
        'sent_via_sms',
    ];

    private const JSON_COLS = [
        'dimensions',
        'star_distribution',
        'value',
        'raw_response',
        'gateway_response',
    ];

    private const NUMERIC_FLOAT_COLS = [
        'price',
        'sale_price',
        'weight',
        'average_rating',
        'total_amount',
        'discount_amount',
        'shipping_charge',
        'amount',
        'discount_value',
        'min_order_amount',
    ];

    private const NUMERIC_INT_COLS = [
        'stock_quantity',
        'order_index',
        'rating',
        'likes',
        'dislikes',
        'total_ratings',
        'total_reviews',
        'quantity',
    ];

    private static function assertTable(string $table): string
    {
        if (!in_array($table, self::ALLOWED_TABLES, true)) {
            throw new InvalidArgumentException("Unsupported table: $table");
        }
        return $table;
    }

    private static function assertIdent(string $col): string
    {
        if (!preg_match('/^[a-zA-Z_][a-zA-Z0-9_]*$/', $col)) {
            throw new InvalidArgumentException("Invalid identifier: $col");
        }
        return $col;
    }

    private static function q(string $col): string
    {
        return Database::quoteIdent(self::assertIdent($col));
    }

    private static function serializeValue(string $col, $val)
    {
        if ($val === null) {
            return null;
        }
        if (in_array($col, self::BOOLEAN_COLS, true)) {
            if (is_string($val)) {
                $lower = strtolower($val);
                return ($lower === 'true' || $lower === '1') ? 1 : 0;
            }
            return $val ? 1 : 0;
        }
        if (in_array($col, self::JSON_COLS, true)) {
            return is_string($val) ? $val : json_encode($val, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        }
        if (is_bool($val)) {
            return $val ? 1 : 0;
        }
        if (is_array($val) || is_object($val)) {
            return json_encode($val, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        }
        return $val;
    }

    public static function deserializeRow(?array $row): ?array
    {
        if ($row === null) {
            return null;
        }
        $out = [];
        foreach ($row as $k => $v) {
            if (in_array($k, self::BOOLEAN_COLS, true) && $v !== null) {
                $out[$k] = (bool) ((int) $v);
            } elseif (in_array($k, self::JSON_COLS, true) && is_string($v)) {
                $decoded = json_decode($v, true);
                $out[$k] = (json_last_error() === JSON_ERROR_NONE) ? $decoded : $v;
            } elseif (in_array($k, self::NUMERIC_FLOAT_COLS, true) && $v !== null && $v !== '') {
                $out[$k] = (float) $v;
            } elseif (in_array($k, self::NUMERIC_INT_COLS, true) && $v !== null && $v !== '') {
                $out[$k] = (int) $v;
            } else {
                $out[$k] = $v;
            }
        }
        return $out;
    }

    private static function parseSelectString(?string $selectStr): array
    {
        $raw = trim((string) ($selectStr ?: '*'));
        if ($raw === '' || $raw === '*') {
            return ['ownCols' => ['*'], 'relations' => []];
        }

        $tokens = [];
        $depth = 0;
        $current = '';
        $len = strlen($raw);
        for ($i = 0; $i < $len; $i++) {
            $ch = $raw[$i];
            if ($ch === '(') {
                $depth++;
            } elseif ($ch === ')') {
                $depth--;
            }
            if ($ch === ',' && $depth === 0) {
                if (trim($current) !== '') {
                    $tokens[] = trim($current);
                }
                $current = '';
            } else {
                $current .= $ch;
            }
        }
        if (trim($current) !== '') {
            $tokens[] = trim($current);
        }

        $ownCols = [];
        $relations = [];

        foreach ($tokens as $token) {
            $parenIdx = strpos($token, '(');
            if ($parenIdx !== false && substr($token, -1) === ')') {
                $name = trim(substr($token, 0, $parenIdx));
                $innerSelect = trim(substr($token, $parenIdx + 1, -1));
                $relations[] = ['name' => self::assertIdent($name), 'innerSelect' => $innerSelect];
            } elseif ($token === '*') {
                $ownCols[] = '*';
            } else {
                $ownCols[] = self::assertIdent($token);
            }
        }

        return [
            'ownCols' => count($ownCols) > 0 ? $ownCols : ['*'],
            'relations' => $relations,
        ];
    }

    private static function buildWhereClause(array $filters): array
    {
        if (empty($filters)) {
            return ['sql' => '', 'params' => [], 'postContains' => [], 'impossible' => false];
        }

        $clauses = [];
        $params = [];
        $postContains = [];

        foreach ($filters as $f) {
            $type = $f['type'] ?? '';
            if ($type === 'or') {
                $expr = (string) ($f['expr'] ?? '');
                $parts = array_filter(array_map('trim', explode(',', $expr)));
                $orClauses = [];
                foreach ($parts as $part) {
                    $dot1 = strpos($part, '.');
                    $dot2 = $dot1 !== false ? strpos($part, '.', $dot1 + 1) : false;
                    if ($dot1 !== false && $dot2 !== false) {
                        $c = self::assertIdent(substr($part, 0, $dot1));
                        $qc = self::q($c);
                        $op = substr($part, $dot1 + 1, $dot2 - $dot1 - 1);
                        $v = substr($part, $dot2 + 1);
                        if ($op === 'eq') {
                            $orClauses[] = "$qc = ?";
                            $params[] = self::serializeValue($c, $v);
                        } elseif ($op === 'neq') {
                            $orClauses[] = "($qc IS NULL OR $qc != ?)";
                            $params[] = self::serializeValue($c, $v);
                        }
                    }
                }
                if (!empty($orClauses)) {
                    $clauses[] = '(' . implode(' OR ', $orClauses) . ')';
                }
                continue;
            }

            $col = self::assertIdent((string) ($f['column'] ?? ''));
            $qcol = self::q($col);
            $val = $f['value'] ?? null;

            if ($type === 'eq') {
                if ($val === null) {
                    $clauses[] = "$qcol IS NULL";
                } else {
                    $clauses[] = "$qcol = ?";
                    $params[] = self::serializeValue($col, $val);
                }
            } elseif ($type === 'neq') {
                if ($val === null) {
                    $clauses[] = "$qcol IS NOT NULL";
                } else {
                    $clauses[] = "($qcol IS NULL OR $qcol != ?)";
                    $params[] = self::serializeValue($col, $val);
                }
            } elseif ($type === 'in') {
                $vals = is_array($val) ? array_values($val) : [];
                if (count($vals) === 0) {
                    return ['sql' => 'WHERE 1 = 0', 'params' => [], 'postContains' => [], 'impossible' => true];
                }
                $placeholders = implode(', ', array_fill(0, count($vals), '?'));
                $clauses[] = "$qcol IN ($placeholders)";
                foreach ($vals as $v) {
                    $params[] = self::serializeValue($col, $v);
                }
            } elseif ($type === 'ilike') {
                $clauses[] = "LOWER(COALESCE($qcol, '')) LIKE LOWER(?)";
                $params[] = (string) $val;
            } elseif ($type === 'contains') {
                $postContains[] = ['column' => $col, 'value' => is_array($val) ? $val : []];
            }
        }

        return [
            'sql' => count($clauses) > 0 ? ('WHERE ' . implode(' AND ', $clauses)) : '',
            'params' => $params,
            'postContains' => $postContains,
            'impossible' => false,
        ];
    }

    private static function matchesSubset($target, array $subset): bool
    {
        if (!is_array($target)) {
            return false;
        }
        foreach ($subset as $k => $v) {
            if (!array_key_exists($k, $target)) {
                return false;
            }
            if (is_array($v)) {
                if (!self::matchesSubset($target[$k], $v)) {
                    return false;
                }
            } elseif ($target[$k] !== $v) {
                return false;
            }
        }
        return true;
    }

    private static function projectColumns(array $row, array $ownCols): array
    {
        if (in_array('*', $ownCols, true)) {
            return $row;
        }
        $out = [];
        foreach ($ownCols as $col) {
            if (array_key_exists($col, $row)) {
                $out[$col] = $row[$col];
            }
        }
        return $out;
    }

    private static function attachRelations(PDO $pdo, string $parentTable, array $rows, array $relations): array
    {
        if (empty($rows) || empty($relations)) {
            return $rows;
        }

        $manyToOneMap = [
            'products:categories' => ['target' => 'categories', 'fk' => 'category_id'],
            'orders:addresses' => ['target' => 'addresses', 'fk' => 'address_id'],
            'order_items:products' => ['target' => 'products', 'fk' => 'product_id'],
            'order_items:product_variants' => ['target' => 'product_variants', 'fk' => 'variant_id'],
            'reviews:products' => ['target' => 'products', 'fk' => 'product_id'],
            'payments:orders' => ['target' => 'orders', 'fk' => 'order_id'],
        ];

        $oneToManyMap = [
            'products:product_images' => ['target' => 'product_images', 'fk' => 'product_id', 'orderBy' => 'ORDER BY is_featured DESC, order_index ASC'],
            'products:product_variants' => ['target' => 'product_variants', 'fk' => 'product_id', 'orderBy' => ''],
            'orders:order_items' => ['target' => 'order_items', 'fk' => 'order_id', 'orderBy' => ''],
            'orders:payments' => ['target' => 'payments', 'fk' => 'order_id', 'orderBy' => 'ORDER BY created_at DESC'],
        ];

        foreach ($relations as $rel) {
            $parsedInner = self::parseSelectString($rel['innerSelect']);
            $key = $parentTable . ':' . $rel['name'];

            if (isset($manyToOneMap[$key])) {
                $cfg = $manyToOneMap[$key];
                $ids = [];
                foreach ($rows as $r) {
                    if (!empty($r[$cfg['fk']])) {
                        $ids[(string) $r[$cfg['fk']]] = $r[$cfg['fk']];
                    }
                }
                $ids = array_values($ids);

                $relatedRows = [];
                if (!empty($ids)) {
                    $placeholders = implode(', ', array_fill(0, count($ids), '?'));
                    $stmt = $pdo->prepare("SELECT * FROM {$cfg['target']} WHERE id IN ($placeholders)");
                    $stmt->execute($ids);
                    foreach ($stmt->fetchAll() as $rr) {
                        $relatedRows[] = self::deserializeRow($rr);
                    }
                    if (!empty($parsedInner['relations'])) {
                        $relatedRows = self::attachRelations($pdo, $cfg['target'], $relatedRows, $parsedInner['relations']);
                    }
                }

                $byId = [];
                foreach ($relatedRows as $rr) {
                    $projected = self::projectColumns($rr, $parsedInner['ownCols']);
                    foreach ($parsedInner['relations'] as $sub) {
                        $projected[$sub['name']] = $rr[$sub['name']] ?? null;
                    }
                    $byId[(string) $rr['id']] = $projected;
                }

                foreach ($rows as $idx => $row) {
                    $fkVal = $row[$cfg['fk']] ?? null;
                    $rows[$idx][$rel['name']] = ($fkVal && isset($byId[(string) $fkVal])) ? $byId[(string) $fkVal] : null;
                }
                continue;
            }

            if (isset($oneToManyMap[$key])) {
                $cfg = $oneToManyMap[$key];
                $parentIds = [];
                foreach ($rows as $r) {
                    if (!empty($r['id'])) {
                        $parentIds[(string) $r['id']] = $r['id'];
                    }
                }
                $parentIds = array_values($parentIds);

                $childRows = [];
                if (!empty($parentIds)) {
                    $placeholders = implode(', ', array_fill(0, count($parentIds), '?'));
                    $stmt = $pdo->prepare("SELECT * FROM {$cfg['target']} WHERE {$cfg['fk']} IN ($placeholders) {$cfg['orderBy']}");
                    $stmt->execute($parentIds);
                    foreach ($stmt->fetchAll() as $cr) {
                        $childRows[] = self::deserializeRow($cr);
                    }
                    if (!empty($parsedInner['relations'])) {
                        $childRows = self::attachRelations($pdo, $cfg['target'], $childRows, $parsedInner['relations']);
                    }
                }

                $grouped = [];
                foreach ($childRows as $cr) {
                    $pid = (string) $cr[$cfg['fk']];
                    $projected = self::projectColumns($cr, $parsedInner['ownCols']);
                    foreach ($parsedInner['relations'] as $sub) {
                        $projected[$sub['name']] = $cr[$sub['name']] ?? null;
                    }
                    $grouped[$pid][] = $projected;
                }

                foreach ($rows as $idx => $row) {
                    $rid = (string) ($row['id'] ?? '');
                    $rows[$idx][$rel['name']] = $grouped[$rid] ?? [];
                }
            }
        }

        return $rows;
    }

    public static function execute(array $desc): array
    {
        $mode = $desc['mode'] ?? 'many';
        try {
            $pdo = Database::getConnection();
            $table = self::assertTable((string) ($desc['table'] ?? ''));
            $action = (string) ($desc['action'] ?? 'select');
            $filters = is_array($desc['filters'] ?? null) ? $desc['filters'] : [];
            $orders = is_array($desc['orders'] ?? null) ? $desc['orders'] : [];

            if ($action === 'select') {
                $where = self::buildWhereClause($filters);
                if ($where['impossible']) {
                    if ($mode === 'single') {
                        return ['data' => null, 'error' => ['message' => 'Row not found', 'code' => 'PGRST116'], 'count' => 0];
                    }
                    return ['data' => $mode === 'maybeSingle' ? null : [], 'error' => null, 'count' => 0];
                }

                $selectOptions = is_array($desc['selectOptions'] ?? null) ? $desc['selectOptions'] : [];
                if (!empty($selectOptions['head']) && ($selectOptions['count'] ?? null) === 'exact') {
                    $stmt = $pdo->prepare("SELECT COUNT(*) AS cnt FROM $table {$where['sql']}");
                    $stmt->execute($where['params']);
                    $cntRes = $stmt->fetch();
                    return ['data' => null, 'error' => null, 'count' => (int) ($cntRes['cnt'] ?? 0)];
                }

                $parsed = self::parseSelectString($desc['select'] ?? '*');
                $orderSql = '';
                if (!empty($orders)) {
                    $parts = [];
                    foreach ($orders as $o) {
                        $ocol = self::q((string) $o['column']);
                        $dir = !empty($o['ascending']) ? 'ASC' : 'DESC';
                        $parts[] = "$ocol $dir";
                    }
                    $orderSql = 'ORDER BY ' . implode(', ', $parts);
                }

                $limitVal = isset($desc['limit']) && is_numeric($desc['limit']) ? (int) $desc['limit'] : 0;
                $limitSql = ($limitVal > 0 && empty($where['postContains'])) ? ("LIMIT $limitVal") : '';

                $stmt = $pdo->prepare("SELECT * FROM $table {$where['sql']} $orderSql $limitSql");
                $stmt->execute($where['params']);
                $rawRows = $stmt->fetchAll();

                $rows = [];
                foreach ($rawRows as $r) {
                    $rows[] = self::deserializeRow($r);
                }

                if (!empty($where['postContains'])) {
                    $rows = array_values(array_filter($rows, static function (array $row) use ($where): bool {
                        foreach ($where['postContains'] as $pc) {
                            if (!self::matchesSubset($row[$pc['column']] ?? null, $pc['value'])) {
                                return false;
                            }
                        }
                        return true;
                    }));
                    if ($limitVal > 0) {
                        $rows = array_slice($rows, 0, $limitVal);
                    }
                }

                if (!empty($parsed['relations'])) {
                    $rows = self::attachRelations($pdo, $table, $rows, $parsed['relations']);
                }

                $finalRows = [];
                foreach ($rows as $row) {
                    $projected = self::projectColumns($row, $parsed['ownCols']);
                    foreach ($parsed['relations'] as $rel) {
                        $projected[$rel['name']] = $row[$rel['name']] ?? null;
                    }
                    $finalRows[] = $projected;
                }

                if ($mode === 'single') {
                    if (count($finalRows) === 0) {
                        return ['data' => null, 'error' => ['message' => 'Row not found', 'code' => 'PGRST116']];
                    }
                    return ['data' => $finalRows[0], 'error' => null];
                }
                if ($mode === 'maybeSingle') {
                    return ['data' => $finalRows[0] ?? null, 'error' => null];
                }

                $out = ['data' => $finalRows, 'error' => null];
                if (($selectOptions['count'] ?? null) === 'exact') {
                    $out['count'] = count($finalRows);
                }
                return $out;
            }

            if ($action === 'insert' || $action === 'upsert') {
                $payload = $desc['payload'] ?? [];
                if (!is_array($payload)) {
                    return ['data' => [], 'error' => null];
                }
                // Detect associative single row vs list of rows
                $isAssoc = !empty($payload) && array_keys($payload) !== range(0, count($payload) - 1);
                $inputRows = $isAssoc ? [$payload] : $payload;
                if (empty($inputRows)) {
                    return ['data' => [], 'error' => null];
                }

                $conflictCol = self::assertIdent((string) ($desc['onConflict'] ?? ($table === 'settings' ? 'key' : 'id')));
                $insertedIds = [];
                $isMysql = Database::isMysql();
                $now = isoNow();
                $tablesWithCreatedAt = ['products', 'categories', 'orders', 'payments', 'reviews', 'coupons', 'otp_logs'];

                $pdo->beginTransaction();
                try {
                    foreach ($inputRows as $rawRow) {
                        if (!is_array($rawRow)) {
                            continue;
                        }
                        $row = $rawRow;
                        if ($table !== 'settings' && empty($row['id'])) {
                            $row['id'] = uuidV4();
                        }
                        if (empty($row['created_at']) && in_array($table, $tablesWithCreatedAt, true)) {
                            $row['created_at'] = $now;
                        }

                        $pkVal = ($table === 'settings') ? ($row['key'] ?? '') : $row['id'];
                        $insertedIds[] = $pkVal;

                        $cols = array_map([self::class, 'assertIdent'], array_keys($row));
                        $qCols = array_map([self::class, 'q'], $cols);
                        $placeholders = implode(', ', array_fill(0, count($cols), '?'));
                        $values = array_map(static fn($c) => self::serializeValue($c, $row[$c]), $cols);

                        if ($action === 'upsert') {
                            $updateCols = array_values(array_filter($cols, static fn($c) => $c !== $conflictCol));
                            if ($isMysql) {
                                if (!empty($updateCols)) {
                                    $updates = implode(', ', array_map(static fn($c) => self::q($c) . ' = VALUES(' . self::q($c) . ')', $updateCols));
                                    $sql = "INSERT INTO $table (" . implode(', ', $qCols) . ") VALUES ($placeholders) ON DUPLICATE KEY UPDATE $updates";
                                } else {
                                    $sql = "INSERT IGNORE INTO $table (" . implode(', ', $qCols) . ") VALUES ($placeholders)";
                                }
                            } else {
                                $qConflict = self::q($conflictCol);
                                if (!empty($updateCols)) {
                                    $updates = implode(', ', array_map(static fn($c) => self::q($c) . ' = excluded.' . self::q($c), $updateCols));
                                    $sql = "INSERT INTO $table (" . implode(', ', $qCols) . ") VALUES ($placeholders) ON CONFLICT($qConflict) DO UPDATE SET $updates";
                                } else {
                                    $sql = "INSERT OR IGNORE INTO $table (" . implode(', ', $qCols) . ") VALUES ($placeholders)";
                                }
                            }
                        } else {
                            $sql = "INSERT INTO $table (" . implode(', ', $qCols) . ") VALUES ($placeholders)";
                        }

                        $stmt = $pdo->prepare($sql);
                        $stmt->execute($values);
                    }
                    $pdo->commit();
                } catch (Throwable $e) {
                    if ($pdo->inTransaction()) {
                        $pdo->rollBack();
                    }
                    throw $e;
                }

                if (empty($desc['returning'])) {
                    return ['data' => null, 'error' => null];
                }

                $pkCol = self::q($table === 'settings' ? 'key' : 'id');
                $placeholders = implode(', ', array_fill(0, count($insertedIds), '?'));
                $stmt = $pdo->prepare("SELECT * FROM $table WHERE $pkCol IN ($placeholders)");
                $stmt->execute($insertedIds);
                $rows = array_map([self::class, 'deserializeRow'], $stmt->fetchAll());

                if ($mode === 'single' || $mode === 'maybeSingle') {
                    return ['data' => $rows[0] ?? null, 'error' => null];
                }
                return ['data' => $rows, 'error' => null];
            }

            if ($action === 'update') {
                $where = self::buildWhereClause($filters);
                if ($where['impossible']) {
                    return ['data' => [], 'error' => null];
                }

                $patch = is_array($desc['payload'] ?? null) ? $desc['payload'] : [];
                $cols = array_map([self::class, 'assertIdent'], array_keys($patch));
                if (empty($cols)) {
                    return ['data' => [], 'error' => null];
                }

                $setSql = implode(', ', array_map(static fn($c) => self::q($c) . ' = ?', $cols));
                $setParams = array_map(static fn($c) => self::serializeValue($c, $patch[$c]), $cols);

                $stmt = $pdo->prepare("UPDATE $table SET $setSql {$where['sql']}");
                $stmt->execute(array_merge($setParams, $where['params']));

                if (empty($desc['returning'])) {
                    return ['data' => null, 'error' => null];
                }

                $fetchStmt = $pdo->prepare("SELECT * FROM $table {$where['sql']}");
                $fetchStmt->execute($where['params']);
                $rows = array_map([self::class, 'deserializeRow'], $fetchStmt->fetchAll());

                if ($mode === 'single') {
                    return ['data' => $rows[0] ?? null, 'error' => null];
                }
                if ($mode === 'maybeSingle') {
                    return ['data' => $rows[0] ?? null, 'error' => null];
                }
                return ['data' => $rows, 'error' => null];
            }

            if ($action === 'delete') {
                $where = self::buildWhereClause($filters);
                if ($where['impossible']) {
                    return ['data' => null, 'error' => null];
                }

                $stmt = $pdo->prepare("DELETE FROM $table {$where['sql']}");
                $stmt->execute($where['params']);
                return ['data' => null, 'error' => null];
            }

            return ['data' => null, 'error' => ['message' => "Unsupported action: $action"]];
        } catch (Throwable $e) {
            return [
                'data' => ($mode === 'single' || $mode === 'maybeSingle') ? null : [],
                'error' => ['message' => $e->getMessage()],
            ];
        }
    }
}
