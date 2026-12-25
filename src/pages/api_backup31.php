<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS, DELETE, PUT");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Content-Type: application/json; charset=UTF-8");


include 'db.php';

function getTaxRate($product_type) {
    $rates = [
        'Frame'        => 18,
        'Sunglasses'   => 18,
        'Lens'         => 5,
        'Contact Lens' => 5,
        'Solutions'    => 5,
        'Others'       => 5,
    ];
    return $rates[$product_type] ?? 5;
}

function calcTax($sale_price, $qty, $tax_rate) {
    $total       = round((float)$sale_price * (int)$qty, 2);
    $taxable_val = round($total / (1 + $tax_rate / 100), 2);
    $tax_val     = round($total - $taxable_val, 2);
    return [(float)$tax_rate, $taxable_val, $tax_val];
}

// Handle preflight OPTIONS request for CORS
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

$action = $_GET['action'] ?? '';

if ($action === 'send_invoice_sms') {
    $msg_from          = $_GET['msg_from'] ?? '';
    $to_sms            = $_GET['to_sms'] ?? '';
    $customer_mobile   = $_GET['customer_mobile'] ?? '';
    $customer_name     = $_GET['customer_name'] ?? '';
    $transaction_number = $_GET['transaction_number'] ?? '';
    $client_code       = $_GET['client_code'] ?? ''; // Pass client code for database connection visibility

    if ($msg_from === "dzitalinfo-opticals-crm" && $to_sms === "bill-invoice") {
        if (empty($customer_mobile) || empty($transaction_number)) {
            echo json_encode(["status" => "error", "message" => "Missing mobile number or transaction token id."]);
            exit;
        }

        // ── DYNAMIC COMPANY DATA LOOKUP ───────────────────────────
       // $comp_name = "Specs Mart";
       // $comp_mob  = "9347071003";

        // Query the tenant table dynamically
        $comp_res = mysqli_query($conn, "SELECT company_name, mobile FROM company_details LIMIT 1");
        if ($comp_res && mysqli_num_rows($comp_res) > 0) {
            $comp_data = mysqli_fetch_assoc($comp_res);
            if (!empty($comp_data['company_name'])) {
                $comp_name = $comp_data['company_name'];
            }
            if (!empty($comp_data['mobile'])) {
                $comp_mob = $comp_data['mobile'];
            }
        }

        // Generate the share link, incorporating the client_code for public deep linking
        $share_link = "https://dzitalinventory.com/dzitalinfo-opticals-crm/print-invoice/" . $transaction_number . "?client_code=" . urlencode($client_code);

        // WhatsApp API credentials
        $user     = "dzitalinfo";
        $password = "Hibujji@123";
        $type     = "203"; // WhatsApp route

        // Formulate customized notification message
        $message_text = "Hi " . $customer_name . ", Click the link below to download the bill " . $share_link . " " . $comp_name . " " . $comp_mob;
        $encoded_message = urlencode($message_text);

        // API URL Formulation
        $url = "https://login.bulksmsgateway.in/textmobilesmsapi.php?"
             . "user=" . urlencode($user)
             . "&password=" . urlencode($password)
             . "&mobile=" . urlencode($customer_mobile)
             . "&message=" . $encoded_message
             . "&type=" . $type;

        // Execute Request via cURL
        $ch = curl_init();
        curl_setopt($ch, CURLOPT_URL, $url);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);

        $response = curl_exec($ch);

        if ($response === false) {
            echo json_encode(["status" => "error", "message" => "cURL Error: " . curl_error($ch)]);
        } else {
            echo json_encode(["status" => "success", "api_response" => $response]);
        }
        curl_close($ch);
        exit;
    }
}


// --- LOGIN CHECK FUNCTION ---
if ($action == 'get_users') {
    $sql = "
        SELECT 
            u.id, u.username, u.full_name, u.role,
            u.branch_name, u.is_active, u.last_login, u.created_at,
            r.id       AS role_id,
            r.role_name
        FROM users u
        LEFT JOIN roles r ON r.id = u.role_id
        ORDER BY u.id ASC
    ";
    $res = mysqli_query($conn, $sql);
    echo json_encode(mysqli_fetch_all($res, MYSQLI_ASSOC));
    exit;
}


// ── SAVE USER (ADD OR UPDATE) ─────────────────────────────────────
if ($action == 'save_user') {
    $data      = json_decode(file_get_contents("php://input"), true);
    $id        = (int)($data['id']          ?? 0);
    $username  = mysqli_real_escape_string($conn, $data['username']    ?? '');
    $full_name = mysqli_real_escape_string($conn, $data['full_name']   ?? '');
    $role_id   = (int)($data['role_id']     ?? 0);
    $role      = mysqli_real_escape_string($conn, $data['role']        ?? '');
    $branch    = mysqli_real_escape_string($conn, $data['branch_name'] ?? '');
    $is_active = (int)($data['is_active']   ?? 1);
    $password  = trim($data['password']     ?? '');

    if (empty($username)) {
        echo json_encode(["status" => "error", "message" => "Username is required"]);
        exit;
    }

    // Check for duplicate username (skip self on edit)
    $dup_check = mysqli_query($conn, "SELECT id FROM users WHERE username = '$username'" . ($id > 0 ? " AND id != $id" : ""));
    if (mysqli_num_rows($dup_check) > 0) {
        echo json_encode(["status" => "error", "message" => "Username '$username' already exists"]);
        exit;
    }

    $role_id_val = $role_id > 0 ? $role_id : 'NULL';

    if ($id > 0) {
        // UPDATE — only change password if a new one is provided
        $pass_clause = '';
        if (!empty($password)) {
            $pass_escaped = mysqli_real_escape_string($conn, $password);
            $pass_clause  = ", password = '$pass_escaped'";
        }
        $sql = "UPDATE users SET
                    username    = '$username',
                    full_name   = '$full_name',
                    role        = '$role',
                    role_id     = $role_id_val,
                    branch_name = '$branch',
                    is_active   = $is_active
                    $pass_clause
                WHERE id = $id";
    } else {
        // INSERT — password is required
        if (empty($password)) {
            echo json_encode(["status" => "error", "message" => "Password is required for new user"]);
            exit;
        }
        $pass_escaped = mysqli_real_escape_string($conn, $password);
        $sql = "INSERT INTO users (username, password, full_name, role, role_id, branch_name, is_active)
                VALUES ('$username', '$pass_escaped', '$full_name', '$role', $role_id_val, '$branch', $is_active)";
    }

    if (mysqli_query($conn, $sql)) {
        echo json_encode(["status" => "success", "message" => "User saved successfully"]);
    } else {
        echo json_encode(["status" => "error", "message" => mysqli_error($conn)]);
    }
    exit;
}


// ── DELETE USER ───────────────────────────────────────────────────
if ($action == 'delete_user') {
    $id = (int)$_GET['id'];

    // Safety: don't delete if only 1 user left
    $count = mysqli_fetch_assoc(mysqli_query($conn, "SELECT COUNT(*) as cnt FROM users"));
    if ((int)$count['cnt'] <= 1) {
        echo json_encode(["status" => "error", "message" => "Cannot delete the only user in the system."]);
        exit;
    }

    mysqli_query($conn, "DELETE FROM users WHERE id = $id");
    echo json_encode(["status" => "success", "message" => "User deleted"]);
    exit;
}


// ── ENHANCED LOGIN (returns permissions from joined role) ─────────
// REPLACE your existing login block with this:

if ($action == 'login') {
    $data = json_decode(file_get_contents("php://input"), true);

    if (!isset($data['username']) || !isset($data['password'])) {
        echo json_encode(["status" => "error", "message" => "Missing credentials"]);
        exit;
    }

    $username = mysqli_real_escape_string($conn, $data['username']);
    $password = $data['password'];

    // JOIN users with roles to get permissions
    $sql = "
        SELECT 
            u.id, u.username, u.password, u.full_name, u.role, u.role_id,
            u.branch_name, u.is_active, u.last_login,
            r.role_name, r.permissions
        FROM users u
        LEFT JOIN roles r ON u.role_id = r.id
        WHERE u.username = '$username'
        LIMIT 1
    ";
    $result = mysqli_query($conn, $sql);

    if (!$result || mysqli_num_rows($result) === 0) {
        echo json_encode(["status" => "error", "message" => "User not found"]);
        exit;
    }

    $user = mysqli_fetch_assoc($result);

    // Check account is active
    if (!$user['is_active']) {
        echo json_encode(["status" => "error", "message" => "Account is inactive. Contact administrator."]);
        exit;
    }

    // Verify password (plain text — same as your existing setup)
    if ($password !== $user['password']) {
        echo json_encode(["status" => "error", "message" => "Incorrect password"]);
        exit;
    }

    // Parse permissions JSON → PHP array
    $permissions = [];
    if (!empty($user['permissions'])) {
        $decoded = json_decode($user['permissions'], true);
        if (is_array($decoded)) {
            $permissions = $decoded;
        }
    }

    // Update last_login
    $uid = (int)$user['id'];
    mysqli_query($conn, "UPDATE users SET last_login = NOW() WHERE id = $uid");

    // Remove password before sending to frontend
    unset($user['password']);

    echo json_encode([
        "status"      => "success",
        "message"     => "Login successful",
        "user"        => [
            "id"          => $user['id'],
            "username"    => $user['username'],
            "full_name"   => $user['full_name'],
            "role"        => $user['role_name'] ?? $user['role'],   // role name from roles table
            "role_id"     => $user['role_id'],
            "branch_name" => $user['branch_name'],
            "last_login"  => $user['last_login'],
            "permissions" => $permissions,   // ← ARRAY, not string
        ]
    ]);
    exit;
}
// --- FETCH PRODUCTS ---
if ($action == 'get_products') {
    $sql = "SELECT * FROM products ORDER BY id DESC";
    $result = mysqli_query($conn, $sql);
    $products = mysqli_fetch_all($result, MYSQLI_ASSOC);
    echo json_encode($products);
}
// 2. SAVE PRODUCT (ADD OR UPDATE)
// if ($action == 'save_product') {
//     $data = json_decode(file_get_contents('php://input'), true);
//     $id = isset($data['id']) ? (int)$data['id'] : 0;

//     // Dynamically build the SQL based on received keys
//     $fields = [];
//     foreach ($data as $key => $value) {
//         if ($key != 'id') {
//             $val = mysqli_real_escape_string($conn, $value);
//             $fields[] = "$key = '$val'";
//         }
//     }
//     $set_clause = implode(", ", $fields);

//     if ($id > 0) {
//         $sql = "UPDATE products SET $set_clause WHERE id = $id";
//     } else {
//         $cols = implode(", ", array_keys($data));
//         $vals = "'" . implode("', '", array_map(function($v) use ($conn) { 
//             return mysqli_real_escape_string($conn, $v); 
//         }, array_values($data))) . "'";
//         $sql = "INSERT INTO products ($cols) VALUES ($vals)";
//     }

//     if (mysqli_query($conn, $sql)) {
//         echo json_encode(["status" => "success", "message" => "Product saved"]);
//     } else {
//         echo json_encode(["status" => "error", "message" => mysqli_error($conn)]);
//     }
//     exit;
// }
// REPLACE the entire save_product action WITH THIS:
if ($action == 'save_product') {
    $data = json_decode(file_get_contents('php://input'), true);
    $id = isset($data['id']) ? (int)$data['id'] : 0;

    // Whitelist of valid product table columns only
    $allowed_columns = [
        'product_type', 'name', 'product_code', 'brand', 'model_name',
        'color', 'size', 'material', 'shape', 'lens_type', 'volume',
        'product_notes', 'purchase_price', 'sale_price', 'stock_quantity',
        'refractive_index', 'gender'
    ];

    $fields = [];
    foreach ($data as $key => $value) {
        if ($key !== 'id' && in_array($key, $allowed_columns)) {
            $val = mysqli_real_escape_string($conn, $value);
            $fields[] = "$key = '$val'";
        }
    }

    if (empty($fields)) {
        echo json_encode(["status" => "error", "message" => "No valid fields to save"]);
        exit;
    }

    $set_clause = implode(", ", $fields);

    if ($id > 0) {
        $sql = "UPDATE products SET $set_clause WHERE id = $id";
    } 
    // else {
    //     // Build INSERT from whitelisted fields only
    //     $insert_data = array_filter($data, fn($k) => $k !== 'id' && in_array($k, $allowed_columns), ARRAY_FILTER_USE_KEY);
    //     $cols = implode(", ", array_keys($insert_data));
    //     $vals = "'" . implode("', '", array_map(fn($v) => mysqli_real_escape_string($conn, $v), array_values($insert_data))) . "'";
    //     $sql = "INSERT INTO products ($cols) VALUES ($vals)";
    // }
 else {
    $insert_data = array_filter($data, fn($k) => $k !== 'id' && in_array($k, $allowed_columns), ARRAY_FILTER_USE_KEY);
    
    // Check if same code + same type already exists → UPDATE instead of INSERT
    $chk_code = mysqli_real_escape_string($conn, $data['product_code'] ?? '');
    $chk_type = mysqli_real_escape_string($conn, $data['product_type'] ?? '');
    $exist = mysqli_query($conn, "SELECT id FROM products WHERE product_code='$chk_code' AND product_type='$chk_type' LIMIT 1");
    
    if ($exist && mysqli_num_rows($exist) > 0) {
        $exist_row = mysqli_fetch_assoc($exist);
        $sql = "UPDATE products SET $set_clause WHERE id = {$exist_row['id']}";
    } else {
        $cols = implode(", ", array_keys($insert_data));
        $vals = "'" . implode("', '", array_map(fn($v) => mysqli_real_escape_string($conn, $v), array_values($insert_data))) . "'";
        $sql = "INSERT INTO products ($cols) VALUES ($vals)";
    }
}
    if (mysqli_query($conn, $sql)) {
        echo json_encode(["status" => "success", "message" => "Product saved"]);
    } else {
        echo json_encode(["status" => "error", "message" => mysqli_error($conn)]);
    }
    exit;
}
// 3. DELETE PRODUCT
if ($action == 'delete_product') {
    $id = (int)$_GET['id'];
    mysqli_query($conn, "DELETE FROM products WHERE id = $id");
    echo json_encode(["status" => "success"]);
    exit;
}

// --- ADD PURCHASE (STOCK ENTRY) ---
// --- ADD PURCHASE (STOCK ENTRY) ---
// --- ADD / UPDATE PURCHASE ---
// 2. Add/Edit Purchase with Stock Update
// --- ADD / UPDATE PURCHASE ---
if ($action == 'add_purchase') {
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (empty($data['header']) || empty($data['items'])) {
        echo json_encode(["status" => "error", "message" => "Invoice header or items cannot be empty."]);
        exit;
    }

    $header   = $data['header'];
    $items    = $data['items'];
    $trans_id = isset($header['id']) ? (int)$header['id'] : 0;

    mysqli_begin_transaction($conn);

    try {
        $acc_id   = isset($header['account_id']) && is_numeric($header['account_id']) ? (int)$header['account_id'] : 0;
        $acc_name = mysqli_real_escape_string($conn, $header['account_name'] ?? 'CASH SUPPLIER');
        $mobile   = mysqli_real_escape_string($conn, $header['bill_number'] ?? '');
        $date     = !empty($header['transaction_date']) ? mysqli_real_escape_string($conn, $header['transaction_date']) : date('Y-m-d');
        $total    = (float)($header['total_amount'] ?? 0);
        $gst      = mysqli_real_escape_string($conn, $header['gst_number'] ?? '');
        $address  = mysqli_real_escape_string($conn, $header['address'] ?? '');
        $purchase_bill_number = mysqli_real_escape_string($conn, $header['purchase_bill_number'] ?? '');
        $master_val = "purchase";

        // ── CHECK COMPANY GST SETTING ──
            $gst_on = true;
            $comp_res = mysqli_query($conn, "SELECT gst_enabled FROM company_details LIMIT 1");
            if ($comp_res && $comp_row = mysqli_fetch_assoc($comp_res)) {
                $gst_on = ((int)$comp_row['gst_enabled'] !== 0);
            }

        // Auto-create supplier account if mobile exists and acc_id is 0
        if ($acc_id === 0 && !empty($mobile)) {
            $check = mysqli_query($conn, "SELECT id FROM accounts WHERE mobile = '$mobile' LIMIT 1");
            if ($row = mysqli_fetch_assoc($check)) {
                $acc_id = (int)$row['id'];
            } else {
                $create_acc = "INSERT INTO accounts (name, mobile, gst_number, address, date_of_birth, account_type) 
                               VALUES ('$acc_name', '$mobile', '$gst', '$address', '', 'suppliers')";
                if (mysqli_query($conn, $create_acc)) {
                    $acc_id = (int)mysqli_insert_id($conn);
                }
            }
        }

        // ── 1. INSERT OR UPDATE TRANSACTION_LIST HEADER ──
        if ($trans_id > 0) {
            $sql_h = "UPDATE transaction_list SET
                        account_id = $acc_id,
                        account_name = '$acc_name',
                        bill_number = '$mobile',
                        purchase_bill_number = '$purchase_bill_number',
                        transaction_date = '$date',
                        total_amount = $total,
                        gst_number = '$gst',
                        address = '$address'
                      WHERE id = $trans_id AND master_data = 'purchase'";

            if (!mysqli_query($conn, $sql_h)) {
                throw new Exception("Header Update Failed: " . mysqli_error($conn));
            }

            // Reverse previous stock before re-inserting
            $old_items_res = mysqli_query($conn, "SELECT product_id, quantity FROM store_details WHERE transaction_id = $trans_id AND master_data = 'purchase'");
            while ($old = mysqli_fetch_assoc($old_items_res)) {
                $old_pid = (int)$old['product_id'];
                $old_qty = (int)$old['quantity'];
                if ($old_pid > 0) {
                    mysqli_query($conn, "UPDATE products SET stock_quantity = stock_quantity - $old_qty WHERE id = $old_pid");
                }
            }

            if (!mysqli_query($conn, "DELETE FROM store_details WHERE transaction_id = $trans_id AND master_data = 'purchase'")) {
                throw new Exception("Clearing previous purchase items failed: " . mysqli_error($conn));
            }
        } else {
            $sql_h = "INSERT INTO transaction_list (
                        account_id, account_name, bill_number, purchase_bill_number,
                        transaction_date, total_amount, gst_number, address, master_data,
                        total_taxable_value, total_tax_value
                      ) VALUES (
                        $acc_id, '$acc_name', '$mobile', '$purchase_bill_number',
                        '$date', $total, '$gst', '$address', '$master_val',
                        0, 0
                      )";

            if (!mysqli_query($conn, $sql_h)) {
                throw new Exception("Header Insert Failed: " . mysqli_error($conn));
            }
            $trans_id = (int)mysqli_insert_id($conn);
        }

        // ── 2. INSERT ITEMS INTO STORE_DETAILS ──
        $grand_taxable = 0.00;
        $grand_tax     = 0.00;

        foreach ($items as $item) {
            $p_id    = (int)($item['product_id'] ?? 0);
            $qty     = (int)($item['qty'] ?? 1);
            $barcode = mysqli_real_escape_string($conn, $item['barcode'] ?? '');

            $i_product_type   = mysqli_real_escape_string($conn, $item['product_type'] ?? 'Frame');
            $i_product_code   = mysqli_real_escape_string($conn, $item['product_code'] ?? '');
            $i_name           = mysqli_real_escape_string($conn, $item['name'] ?? '');
            $i_brand          = mysqli_real_escape_string($conn, $item['brand'] ?? '');
            $i_color          = mysqli_real_escape_string($conn, $item['color'] ?? '');
            $i_size           = mysqli_real_escape_string($conn, $item['size'] ?? '');
            $i_gender         = mysqli_real_escape_string($conn, $item['gender'] ?? '');
            $i_purchase_price = (float)($item['purchase_price'] ?? 0);
            $i_sale_price     = (float)($item['sale_price'] ?? 0);

            // Calculate GST
                       if ($gst_on) {
                $i_tax_rate = getTaxRate($i_product_type);
                [$i_tax, $i_taxable_value, $i_tax_value]       = calcTax($i_purchase_price, 1, $i_tax_rate);
                [, $i_total_taxable_value, $i_total_tax_value] = calcTax($i_purchase_price, $qty, $i_tax_rate);
            } else {
                $i_tax = 0; $i_taxable_value = 0; $i_tax_value = 0;
                $i_total_taxable_value = 0; $i_total_tax_value = 0;
            }
            $grand_taxable += $i_total_taxable_value;
            $grand_tax     += $i_total_tax_value;

            $sql_i = "INSERT INTO store_details (
                        transaction_id, account_id, account_name, product_id, master_data,
                        product_type, product_code, purchase_bill_number, barcode,
                        name, brand, purchase_price, sale_price, quantity,
                        color, size, gender, transaction_date, gst_number, address,
                        tax, taxable_value, tax_value, total_taxable_value, total_tax_value
                      ) VALUES (
                        $trans_id, $acc_id, '$acc_name', $p_id, '$master_val',
                        '$i_product_type', '$i_product_code', '$purchase_bill_number', '$barcode',
                        '$i_name', '$i_brand', $i_purchase_price, $i_sale_price, $qty,
                        '$i_color', '$i_size', '$i_gender', '$date', '$gst', '$address',
                        $i_tax, $i_taxable_value, $i_tax_value, $i_total_taxable_value, $i_total_tax_value
                      )";

            if (!mysqli_query($conn, $sql_i)) {
                throw new Exception("Item Insert Failed: " . mysqli_error($conn));
            }

            // Update product stock if matched with master table
            if ($p_id > 0) {
                mysqli_query($conn, "UPDATE products SET stock_quantity = stock_quantity + $qty WHERE id = $p_id");
            }
        }

        // ── 3. UPDATE HEADER TAX TOTALS ──
        $grand_taxable = round($grand_taxable, 2);
        $grand_tax     = round($grand_tax, 2);
        
        mysqli_query($conn, "UPDATE transaction_list SET
                                total_taxable_value = $grand_taxable,
                                total_tax_value = $grand_tax
                             WHERE id = $trans_id");

        mysqli_commit($conn);

        $msg = $gst_on
            ? "Purchase saved successfully! Taxable: ₹$grand_taxable | GST: ₹$grand_tax | Total: ₹$total"
            : "Purchase saved successfully! Total: ₹$total";
        echo json_encode(["status" => "success", "message" => $msg]);

    } catch (Exception $e) {
        mysqli_rollback($conn);
        echo json_encode(["status" => "error", "message" => $e->getMessage()]);
    }
    exit;
}
// --- FETCH PURCHASE REPORT ---
if ($action == 'get_purchase_report') {
    $from = mysqli_real_escape_string($conn, $_GET['from']);
    $to = mysqli_real_escape_string($conn, $_GET['to']);
    
    $sql = "SELECT * FROM transaction_list 
            WHERE master_data = 'purchase' AND transaction_date BETWEEN '$from' AND '$to' 
            ORDER BY transaction_date DESC";
            
    $result = mysqli_query($conn, $sql);
    $report = mysqli_fetch_all($result, MYSQLI_ASSOC);
    echo json_encode($report);
}
// if ($action == 'get_purchase_report') {
//     $from = mysqli_real_escape_string($conn, $_GET['from']);
//     $to = mysqli_real_escape_string($conn, $_GET['to']);
    
//     $sql = "SELECT * FROM transaction_list 
//             WHERE transaction_date BETWEEN '$from' AND '$to' 
//             ORDER BY transaction_date DESC";
            
//     $result = mysqli_query($conn, $sql);
//     $report = mysqli_fetch_all($result, MYSQLI_ASSOC);
//     echo json_encode($report);
// }
// --- FETCH SINGLE TRANSACTION FOR EDITING ---
if ($action == 'get_transaction_details') {
    $id = (int)$_GET['id'];
    
    // Get Header
    $header_res = mysqli_query($conn, "SELECT * FROM transaction_list WHERE id = $id");
    $header = mysqli_fetch_assoc($header_res);
    
    // Get Items
    $items_res = mysqli_query($conn, "SELECT * FROM store_details WHERE transaction_id = $id");
    $items = mysqli_fetch_all($items_res, MYSQLI_ASSOC);
    
    echo json_encode(["header" => $header, "items" => $items]);
}
// --- DELETE TRANSACTION ---
// --- DELETE TRANSACTION (PURCHASE OR SALE) ---
// if ($action == 'delete_transaction') {
//     $id = (int)$_GET['id'];
    
//     // Check if the ID exists first
//     $check = mysqli_query($conn, "SELECT id FROM transaction_list WHERE id = $id");
//     if (mysqli_num_rows($check) > 0) {
//         $sql = "DELETE FROM transaction_list WHERE id = $id";
//         if (mysqli_query($conn, $sql)) {
//             echo json_encode(["status" => "success", "message" => "Record deleted successfully!"]);
//         } else {
//             echo json_encode(["status" => "error", "message" => "Database Error: " . mysqli_error($conn)]);
//         }
//     } else {
//         echo json_encode(["status" => "error", "message" => "Record not found."]);
//     }
//     exit;
// }
if ($action == 'delete_transaction') {
    $id = (int)$_GET['id'];
    
    $check = mysqli_query($conn, "SELECT id FROM transaction_list WHERE id = $id");
    if (mysqli_num_rows($check) === 0) {
        echo json_encode(["status" => "error", "message" => "Record not found."]);
        exit;
    }

    mysqli_begin_transaction($conn);
    try {
        // Delete items from store_details first
        if (!mysqli_query($conn, "DELETE FROM store_details WHERE transaction_id = $id"))
            throw new Exception("store_details delete failed: " . mysqli_error($conn));

        // Then delete the header from transaction_list
        if (!mysqli_query($conn, "DELETE FROM transaction_list WHERE id = $id"))
            throw new Exception("transaction_list delete failed: " . mysqli_error($conn));

        mysqli_commit($conn);
        echo json_encode(["status" => "success", "message" => "Record deleted successfully!"]);

    } catch (Exception $e) {
        mysqli_rollback($conn);
        echo json_encode(["status" => "error", "message" => $e->getMessage()]);
    }
    exit;
}
// 1. Search Products for Popup
// if ($action == 'search_products_master') {
//     $q = mysqli_real_escape_string($conn, $_GET['q']);
//     $sql = "SELECT * FROM products WHERE name LIKE '%$q%' OR product_code LIKE '%$q%' LIMIT 10";
//     echo json_encode(mysqli_fetch_all(mysqli_query($conn, $sql), MYSQLI_ASSOC));
//     exit;
// }
// 1. Search Products for Popup
if ($action == 'search_products_master') {
    $q = mysqli_real_escape_string($conn, $_GET['q']);
    $sql = "SELECT * FROM products WHERE name LIKE '%$q%' OR product_code LIKE '%$q%' LIMIT 10";
    echo json_encode(mysqli_fetch_all(mysqli_query($conn, $sql), MYSQLI_ASSOC));
    exit;
}

// 1b. Get single product by exact product_code (used after manual save to get new ID)
// if ($action == 'get_product_by_code') {
//     $code = mysqli_real_escape_string($conn, $_GET['code']);
//     $sql = "SELECT * FROM products WHERE product_code = '$code' LIMIT 1";
//     $res = mysqli_query($conn, $sql);
//     if ($res && mysqli_num_rows($res) > 0) {
//         echo json_encode(["status" => "success", "data" => mysqli_fetch_assoc($res)]);
//     } else {
//         echo json_encode(["status" => "error", "message" => "Product not found"]);
//     }
//     exit;
// }
if ($action == 'get_product_by_code') {
    $code = mysqli_real_escape_string($conn, $_GET['code']);
    $type = mysqli_real_escape_string($conn, $_GET['type'] ?? '');
    $type_clause = !empty($type) ? "AND product_type = '$type'" : "";
    $sql = "SELECT * FROM products WHERE product_code = '$code' $type_clause LIMIT 1";
    $res = mysqli_query($conn, $sql);
    if ($res && mysqli_num_rows($res) > 0) {
        echo json_encode(["status" => "success", "data" => mysqli_fetch_assoc($res)]);
    } else {
        echo json_encode(["status" => "error", "message" => "Product not found"]);
    }
    exit;
}
// --- SEARCH PRODUCTS FROM STORE DETAILS (Inventory Source) ---
if ($action == 'search_products_master_by_purchase') {
    $q = mysqli_real_escape_string($conn, $_GET['q']);
    // We search only in 'purchase' entries to act as current stock source
    // Searching by Name, Product Code, or Barcode
    $sql = "SELECT * FROM store_details 
            WHERE master_data = 'purchase' 
            AND (name LIKE '%$q%' OR product_code LIKE '%$q%' OR barcode LIKE '%$q%' OR brand LIKE '%$q%' OR material LIKE '%$q%' OR shape LIKE '%$q%') 
             
        UNION
        
        SELECT * FROM store_details 
        WHERE lens_type LIKE '%$q%' 
            GROUP BY barcode, product_code 
            LIMIT 15";
            
    $res = mysqli_query($conn, $sql);
    echo json_encode(mysqli_fetch_all($res, MYSQLI_ASSOC));
    exit;
}
// --- GET PRODUCTS FOR SALES DROPDOWN ---
if ($action == 'search_products') {
    // Fetches unique products currently in stock from store_details
    $sql = "SELECT product_code, brand, product_type, sale_price, SUM(quantity) as stock 
            FROM store_details 
            WHERE master_data = 'purchase' 
            GROUP BY product_code";
    $result = mysqli_query($conn, $sql);
    echo json_encode(mysqli_fetch_all($result, MYSQLI_ASSOC));
}

// --- SAVE SALE ORDER ---
// --- SAVE SALE ORDER (FIXED) ---
// if ($action == 'add_sale') {
//     $data = json_decode(file_get_contents("php://input"), true);
//     $header = $data['header'];
//     $items = $data['items'];
//     $headerId = $header['id'] ?? null;

//     mysqli_begin_transaction($conn);
//     try {
//         $acc_id = (int)($header['account_id'] ?? 0);
//         $acc_name = mysqli_real_escape_string($conn, $header['account_name'] ?? '');
//         $mobile = mysqli_real_escape_string($conn, $header['mobile'] ?? '');
//         $date = mysqli_real_escape_string($conn, $header['date'] ?? date('Y-m-d'));
//         $dob = mysqli_real_escape_string($conn, $header['date_of_birth'] ?? '');
//         $gst = mysqli_real_escape_string($conn, $header['gst_number'] ?? '');
//         $address = mysqli_real_escape_string($conn, $header['address'] ?? '');
//         // Add this with other sanitized header vars (around line where $date is set)
// $delivery_date = mysqli_real_escape_string($conn, $header['delivery_date'] ?? '');
//         $total = (float)($header['total_amount'] ?? 0);
        
//         // REFERRAL FIELDS
//         $refer_id = (int)($header['refer_id'] ?? 0);
//         $refer_name = mysqli_real_escape_string($conn, $header['refer_name'] ?? '');
        
//         // --- ALL PRESCRIPTION FIELDS (OLD + NEW MATRIX) ---
//         // Basic / Summary fields
//         $re_sph = mysqli_real_escape_string($conn, $header['re_sph'] ?? '');
//         $re_cyl = mysqli_real_escape_string($conn, $header['re_cyl'] ?? '');
//         $re_axis = mysqli_real_escape_string($conn, $header['re_axis'] ?? '');
//         $re_add = mysqli_real_escape_string($conn, $header['re_add'] ?? '');
//         $le_sph = mysqli_real_escape_string($conn, $header['le_sph'] ?? '');
//         $le_cyl = mysqli_real_escape_string($conn, $header['le_cyl'] ?? '');
//         $le_axis = mysqli_real_escape_string($conn, $header['le_axis'] ?? '');
//         $le_add = mysqli_real_escape_string($conn, $header['le_add'] ?? '');
//         $pd_distance = mysqli_real_escape_string($conn, $header['pd_distance'] ?? '');
//         $prescription_note = mysqli_real_escape_string($conn, $header['prescription_note'] ?? '');

//         // NEW MATRIX FIELDS (DV/NV/VA/PD)
//         $dv_re_sph = mysqli_real_escape_string($conn, $header['dv_re_sph'] ?? '');
//         $dv_re_cyl = mysqli_real_escape_string($conn, $header['dv_re_cyl'] ?? '');
//         $dv_re_axis = mysqli_real_escape_string($conn, $header['dv_re_axis'] ?? '');
//         $dv_re_pd = mysqli_real_escape_string($conn, $header['dv_re_pd'] ?? '');
//         $dv_re_va = mysqli_real_escape_string($conn, $header['dv_re_va'] ?? '');

//         $dv_le_sph = mysqli_real_escape_string($conn, $header['dv_le_sph'] ?? '');
//         $dv_le_cyl = mysqli_real_escape_string($conn, $header['dv_le_cyl'] ?? '');
//         $dv_le_axis = mysqli_real_escape_string($conn, $header['dv_le_axis'] ?? '');
//         $dv_le_pd = mysqli_real_escape_string($conn, $header['dv_le_pd'] ?? '');
//         $dv_le_va = mysqli_real_escape_string($conn, $header['dv_le_va'] ?? '');

//         $nv_re_sph = mysqli_real_escape_string($conn, $header['nv_re_sph'] ?? '');
//         $nv_re_cyl = mysqli_real_escape_string($conn, $header['nv_re_cyl'] ?? '');
//         $nv_re_axis = mysqli_real_escape_string($conn, $header['nv_re_axis'] ?? '');
//         $nv_re_pd = mysqli_real_escape_string($conn, $header['nv_re_pd'] ?? '');
//         $nv_re_va = mysqli_real_escape_string($conn, $header['nv_re_va'] ?? '');

//         $nv_le_sph = mysqli_real_escape_string($conn, $header['nv_le_sph'] ?? '');
//         $nv_le_cyl = mysqli_real_escape_string($conn, $header['nv_le_cyl'] ?? '');
//         $nv_le_axis = mysqli_real_escape_string($conn, $header['nv_le_axis'] ?? '');
//         $nv_le_pd = mysqli_real_escape_string($conn, $header['nv_le_pd'] ?? '');
//         $nv_le_va = mysqli_real_escape_string($conn, $header['nv_le_va'] ?? '');

//         $add_re_sph = mysqli_real_escape_string($conn, $header['add_re_sph'] ?? '');
//         $add_le_sph = mysqli_real_escape_string($conn, $header['add_le_sph'] ?? '');
//         $lens_type_note = mysqli_real_escape_string($conn, $header['lens_type_note'] ?? '');

//         $master_val = "sale";

//         // Account Linking Logic
//         if ($acc_id == 0 && !empty($mobile)) {
//             $check = mysqli_query($conn, "SELECT id FROM accounts WHERE mobile = '$mobile'");
//             if ($row = mysqli_fetch_assoc($check)) { $acc_id = $row['id']; } 
//             else {
//                 mysqli_query($conn, "INSERT INTO accounts (name, mobile, gst_number, address, date_of_birth, account_type) VALUES ('$acc_name', '$mobile', '$gst', '$address', '$dob', 'accounts')");
//                 $acc_id = mysqli_insert_id($conn);
//             }
//         }

//         if ($headerId) {
//             // UPDATE HEADER with all old and new fields
//             $sql_h = "UPDATE transaction_list SET 
//                       account_id=$acc_id, account_name='$acc_name', bill_number='$mobile', transaction_date='$date', total_amount='$total', 
//                       gst_number='$gst', address='$address', date_of_birth='$dob', master_data='$master_val',
//                       refer_id=$refer_id, refer_name='$refer_name',delivery_date='$delivery_date', 
//                       re_sph='$re_sph', re_cyl='$re_cyl', re_axis='$re_axis', re_add='$re_add',
//                       le_sph='$le_sph', le_cyl='$le_cyl', le_axis='$le_axis', le_add='$le_add',
//                       pd_distance='$pd_distance', prescription_note='$prescription_note',
//                       dv_re_sph='$dv_re_sph', dv_re_cyl='$dv_re_cyl', dv_re_axis='$dv_re_axis', dv_re_pd='$dv_re_pd', dv_re_va='$dv_re_va',
//                       dv_le_sph='$dv_le_sph', dv_le_cyl='$dv_le_cyl', dv_le_axis='$dv_le_axis', dv_le_pd='$dv_le_pd', dv_le_va='$dv_le_va',
//                       nv_re_sph='$nv_re_sph', nv_re_cyl='$nv_re_cyl', nv_re_axis='$nv_re_axis', nv_re_pd='$nv_re_pd', nv_re_va='$nv_re_va',
//                       nv_le_sph='$nv_le_sph', nv_le_cyl='$nv_le_cyl', nv_le_axis='$nv_le_axis', nv_le_pd='$nv_le_pd', nv_le_va='$nv_le_va',
//                       add_re_sph='$add_re_sph', add_le_sph='$add_le_sph', lens_type_note='$lens_type_note'
//                       WHERE id=$headerId";
//             mysqli_query($conn, $sql_h);
//             mysqli_query($conn, "DELETE FROM store_details WHERE transaction_id=$headerId");
//             $t_id = $headerId;
//         } else {
//             // INSERT HEADER
//             $sql_h = "INSERT INTO transaction_list (
//                 account_id, account_name, bill_number, delivery_date,transaction_date, total_amount, gst_number, address, date_of_birth, master_data, refer_id, refer_name, 
//                 re_sph, re_cyl, re_axis, re_add, le_sph, le_cyl, le_axis, le_add, pd_distance, prescription_note,
//                 dv_re_sph, dv_re_cyl, dv_re_axis, dv_re_pd, dv_re_va, dv_le_sph, dv_le_cyl, dv_le_axis, dv_le_pd, dv_le_va, 
//                 nv_re_sph, nv_re_cyl, nv_re_axis, nv_re_pd, nv_re_va, nv_le_sph, nv_le_cyl, nv_le_axis, nv_le_pd, nv_le_va, 
//                 add_re_sph, add_le_sph, lens_type_note
//             ) VALUES (
//                 $acc_id, '$acc_name', '$mobile', '$delivery_date','$date', '$total', '$gst', '$address', '$dob', '$master_val', $refer_id, '$refer_name', 
//                 '$re_sph', '$re_cyl', '$re_axis', '$re_add', '$le_sph', '$le_cyl', '$le_axis', '$le_add', '$pd_distance', '$prescription_note',
//                 '$dv_re_sph', '$dv_re_cyl', '$dv_re_axis', '$dv_re_pd', '$dv_re_va', '$dv_le_sph', '$dv_le_cyl', '$dv_le_axis', '$dv_le_pd', '$dv_le_va', 
//                 '$nv_re_sph', '$nv_re_cyl', '$nv_re_axis', '$nv_re_pd', '$nv_re_va', '$nv_le_sph', '$nv_le_cyl', '$nv_le_axis', '$nv_le_pd', '$nv_le_va', 
//                 '$add_re_sph', '$add_le_sph', '$lens_type_note'
//             )";
//             mysqli_query($conn, $sql_h);
//             $t_id = mysqli_insert_id($conn);
//         }

//         foreach ($items as $item) {
//             $p_id = (int)($item['product_id'] ?? 0);
//             $qty = (int)($item['qty'] ?? 0);
//             $barcode = mysqli_real_escape_string($conn, $item['barcode'] ?? '');

//             $sql_i = "INSERT INTO store_details (
//                 transaction_id, account_id, account_name, product_id, master_data, product_type, product_code, barcode, name, brand, 
//                 purchase_price, sale_price, quantity, material, shape, model_name, color, size, gender, transaction_date,delivery_date,
//  gst_number, address, date_of_birth, refer_id, refer_name,
//                 re_sph, re_cyl, re_axis, re_add, le_sph, le_cyl, le_axis, le_add
//             ) VALUES (
//                 '$t_id', $acc_id, '$acc_name', '$p_id', '$master_val', 
//                 '".mysqli_real_escape_string($conn, $item['product_type'])."', 
//                 '".mysqli_real_escape_string($conn, $item['product_code'])."', 
//                 '$barcode',
//                 '".mysqli_real_escape_string($conn, $item['name'])."', 
//                 '".mysqli_real_escape_string($conn, $item['brand'])."', 
//                 '".(float)$item['purchase_price']."', 
//                 '".(float)$item['sale_price']."', 
//                 '$qty', 
//                 '".mysqli_real_escape_string($conn, $item['material'])."', 
//                 '".mysqli_real_escape_string($conn, $item['shape'])."', 
//                 '".mysqli_real_escape_string($conn, $item['model_name'])."', 
//                 '".mysqli_real_escape_string($conn, $item['color'])."', 
//                 '".mysqli_real_escape_string($conn, $item['size'])."', 
//                 '".mysqli_real_escape_string($conn, $item['gender'])."', 
//                 '$date', '$delivery_date','$gst', '$address', '$dob', $refer_id, '$refer_name',
//                 '$re_sph', '$re_cyl', '$re_axis', '$re_add', '$le_sph', '$le_cyl', '$le_axis', '$le_add'
//             )";
//             mysqli_query($conn, $sql_i);

//             if ($p_id > 0) {
//                 mysqli_query($conn, "UPDATE products SET stock_quantity = stock_quantity - $qty WHERE id = $p_id");
//             }
//         }

//         mysqli_commit($conn);
//         echo json_encode(["status" => "success", "message" => "Sale completed with Account ID: $acc_id"]);
//     } catch (Exception $e) {
//         mysqli_rollback($conn);
//         echo json_encode(["status" => "error", "message" => $e->getMessage()]);
//     }
//     exit;
// }

// if ($action == 'add_sale') {
//     $data   = json_decode(file_get_contents("php://input"), true);
//     $header = $data['header'];
//     $items  = $data['items'];
//     $headerId = $header['id'] ?? null;

//     mysqli_begin_transaction($conn);
//     try {
//         // ── Sanitize header fields ──────────────────────────────
//         $acc_id    = (int)($header['account_id'] ?? 0);
//         $acc_name  = mysqli_real_escape_string($conn, $header['account_name']  ?? '');
//         $mobile    = mysqli_real_escape_string($conn, $header['mobile']        ?? '');
//         $date      = mysqli_real_escape_string($conn, $header['date']          ?? date('Y-m-d'));
//         $dob       = mysqli_real_escape_string($conn, $header['date_of_birth'] ?? '');
//         $gst       = mysqli_real_escape_string($conn, $header['gst_number']    ?? '');
//         $address   = mysqli_real_escape_string($conn, $header['address']       ?? '');
//         $del_date  = mysqli_real_escape_string($conn, $header['delivery_date'] ?? '');
//         $total     = (float)($header['total_amount'] ?? 0);
//         $refer_id  = (int)($header['refer_id']   ?? 0);
//         $refer_name = mysqli_real_escape_string($conn, $header['refer_name']   ?? '');
//         $master_val = "sale";

//         // ── Header-level prescription (order-level summary) ────
//         $re_sph  = mysqli_real_escape_string($conn, $header['re_sph']  ?? '');
//         $re_cyl  = mysqli_real_escape_string($conn, $header['re_cyl']  ?? '');
//         $re_axis = mysqli_real_escape_string($conn, $header['re_axis'] ?? '');
//         $re_add  = mysqli_real_escape_string($conn, $header['re_add']  ?? '');
//         $le_sph  = mysqli_real_escape_string($conn, $header['le_sph']  ?? '');
//         $le_cyl  = mysqli_real_escape_string($conn, $header['le_cyl']  ?? '');
//         $le_axis = mysqli_real_escape_string($conn, $header['le_axis'] ?? '');
//         $le_add  = mysqli_real_escape_string($conn, $header['le_add']  ?? '');
//         $pd_distance       = mysqli_real_escape_string($conn, $header['pd_distance']       ?? '');
//         $prescription_note = mysqli_real_escape_string($conn, $header['prescription_note'] ?? '');

//         // ── Header-level DV/NV/ADD matrix ──────────────────────
//         $dv_re_sph  = mysqli_real_escape_string($conn, $header['dv_re_sph']  ?? '');
//         $dv_re_cyl  = mysqli_real_escape_string($conn, $header['dv_re_cyl']  ?? '');
//         $dv_re_axis = mysqli_real_escape_string($conn, $header['dv_re_axis'] ?? '');
//         $dv_re_pd   = mysqli_real_escape_string($conn, $header['dv_re_pd']   ?? '');
//         $dv_re_va   = mysqli_real_escape_string($conn, $header['dv_re_va']   ?? '');
//         $dv_le_sph  = mysqli_real_escape_string($conn, $header['dv_le_sph']  ?? '');
//         $dv_le_cyl  = mysqli_real_escape_string($conn, $header['dv_le_cyl']  ?? '');
//         $dv_le_axis = mysqli_real_escape_string($conn, $header['dv_le_axis'] ?? '');
//         $dv_le_pd   = mysqli_real_escape_string($conn, $header['dv_le_pd']   ?? '');
//         $dv_le_va   = mysqli_real_escape_string($conn, $header['dv_le_va']   ?? '');
//         $nv_re_sph  = mysqli_real_escape_string($conn, $header['nv_re_sph']  ?? '');
//         $nv_re_cyl  = mysqli_real_escape_string($conn, $header['nv_re_cyl']  ?? '');
//         $nv_re_axis = mysqli_real_escape_string($conn, $header['nv_re_axis'] ?? '');
//         $nv_re_pd   = mysqli_real_escape_string($conn, $header['nv_re_pd']   ?? '');
//         $nv_re_va   = mysqli_real_escape_string($conn, $header['nv_re_va']   ?? '');
//         $nv_le_sph  = mysqli_real_escape_string($conn, $header['nv_le_sph']  ?? '');
//         $nv_le_cyl  = mysqli_real_escape_string($conn, $header['nv_le_cyl']  ?? '');
//         $nv_le_axis = mysqli_real_escape_string($conn, $header['nv_le_axis'] ?? '');
//         $nv_le_pd   = mysqli_real_escape_string($conn, $header['nv_le_pd']   ?? '');
//         $nv_le_va   = mysqli_real_escape_string($conn, $header['nv_le_va']   ?? '');
//         $add_re_sph   = mysqli_real_escape_string($conn, $header['add_re_sph']   ?? '');
//         $add_le_sph   = mysqli_real_escape_string($conn, $header['add_le_sph']   ?? '');
//         $lens_type_note = mysqli_real_escape_string($conn, $header['lens_type_note'] ?? '');

//         // ── Account linking ─────────────────────────────────────
//         if ($acc_id == 0 && !empty($mobile)) {
//             $check = mysqli_query($conn, "SELECT id FROM accounts WHERE mobile = '$mobile'");
//             if ($row = mysqli_fetch_assoc($check)) {
//                 $acc_id = $row['id'];
//             } else {
//                 mysqli_query($conn, "INSERT INTO accounts 
//                     (name, mobile, gst_number, address, date_of_birth, account_type) 
//                     VALUES ('$acc_name', '$mobile', '$gst', '$address', '$dob', 'accounts')");
//                 $acc_id = mysqli_insert_id($conn);
//             }
//         }


//         // ── INSERT or UPDATE transaction_list header ────────────
//         if ($headerId) {
//             $sql_h = "UPDATE transaction_list SET
//                 account_id=$acc_id, account_name='$acc_name', bill_number='$mobile',
//                 transaction_date='$date', delivery_date='$del_date', total_amount='$total',
//                 gst_number='$gst', address='$address', date_of_birth='$dob',
//                 master_data='$master_val', refer_id=$refer_id, refer_name='$refer_name',
//                 re_sph='$re_sph', re_cyl='$re_cyl', re_axis='$re_axis', re_add='$re_add',
//                 le_sph='$le_sph', le_cyl='$le_cyl', le_axis='$le_axis', le_add='$le_add',
//                 pd_distance='$pd_distance', prescription_note='$prescription_note',
//                 dv_re_sph='$dv_re_sph', dv_re_cyl='$dv_re_cyl', dv_re_axis='$dv_re_axis',
//                 dv_re_pd='$dv_re_pd', dv_re_va='$dv_re_va',
//                 dv_le_sph='$dv_le_sph', dv_le_cyl='$dv_le_cyl', dv_le_axis='$dv_le_axis',
//                 dv_le_pd='$dv_le_pd', dv_le_va='$dv_le_va',
//                 nv_re_sph='$nv_re_sph', nv_re_cyl='$nv_re_cyl', nv_re_axis='$nv_re_axis',
//                 nv_re_pd='$nv_re_pd', nv_re_va='$nv_re_va',
//                 nv_le_sph='$nv_le_sph', nv_le_cyl='$nv_le_cyl', nv_le_axis='$nv_le_axis',
//                 nv_le_pd='$nv_le_pd', nv_le_va='$nv_le_va',
//                 add_re_sph='$add_re_sph', add_le_sph='$add_le_sph',
//                 lens_type_note='$lens_type_note'
//                 WHERE id=$headerId";

//             if (!mysqli_query($conn, $sql_h)) throw new Exception("Header update failed: " . mysqli_error($conn));

//             // Delete old items so we re-insert fresh
//             if (!mysqli_query($conn, "DELETE FROM store_details WHERE transaction_id=$headerId"))
//                 throw new Exception("Clearing old items failed: " . mysqli_error($conn));

//             $t_id = $headerId;
//         } else {
//             $sql_h = "INSERT INTO transaction_list (
//                 account_id, account_name, bill_number, transaction_date, delivery_date,
//                 total_amount, gst_number, address, date_of_birth, master_data,
//                 refer_id, refer_name,
//                 re_sph, re_cyl, re_axis, re_add,
//                 le_sph, le_cyl, le_axis, le_add,
//                 pd_distance, prescription_note,
//                 dv_re_sph, dv_re_cyl, dv_re_axis, dv_re_pd, dv_re_va,
//                 dv_le_sph, dv_le_cyl, dv_le_axis, dv_le_pd, dv_le_va,
//                 nv_re_sph, nv_re_cyl, nv_re_axis, nv_re_pd, nv_re_va,
//                 nv_le_sph, nv_le_cyl, nv_le_axis, nv_le_pd, nv_le_va,
//                 add_re_sph, add_le_sph, lens_type_note
//             ) VALUES (
//                 $acc_id, '$acc_name', '$mobile', '$date', '$del_date',
//                 '$total', '$gst', '$address', '$dob', '$master_val',
//                 $refer_id, '$refer_name',
//                 '$re_sph', '$re_cyl', '$re_axis', '$re_add',
//                 '$le_sph', '$le_cyl', '$le_axis', '$le_add',
//                 '$pd_distance', '$prescription_note',
//                 '$dv_re_sph', '$dv_re_cyl', '$dv_re_axis', '$dv_re_pd', '$dv_re_va',
//                 '$dv_le_sph', '$dv_le_cyl', '$dv_le_axis', '$dv_le_pd', '$dv_le_va',
//                 '$nv_re_sph', '$nv_re_cyl', '$nv_re_axis', '$nv_re_pd', '$nv_re_va',
//                 '$nv_le_sph', '$nv_le_cyl', '$nv_le_axis', '$nv_le_pd', '$nv_le_va',
//                 '$add_re_sph', '$add_le_sph', '$lens_type_note'
//             )";

//             if (!mysqli_query($conn, $sql_h)) throw new Exception("Header insert failed: " . mysqli_error($conn));
//             $t_id = mysqli_insert_id($conn);
//         }

//         // ── INSERT each item into store_details ─────────────────
//         foreach ($items as $item) {
//             $p_id    = (int)($item['product_id'] ?? 0);
//             $qty     = (int)($item['qty']         ?? 0);
//             $barcode = mysqli_real_escape_string($conn, $item['barcode'] ?? '');

//             // Basic item fields
//             $i_product_type  = mysqli_real_escape_string($conn, $item['product_type']  ?? '');
//             $i_product_code  = mysqli_real_escape_string($conn, $item['product_code']  ?? '');
//             $i_name          = mysqli_real_escape_string($conn, $item['name']          ?? '');
//             $i_brand         = mysqli_real_escape_string($conn, $item['brand']         ?? '');
//             $i_model_name    = mysqli_real_escape_string($conn, $item['model_name']    ?? '');
//             $i_color         = mysqli_real_escape_string($conn, $item['color']         ?? '');
//             $i_size          = mysqli_real_escape_string($conn, $item['size']          ?? '');
//             $i_gender        = mysqli_real_escape_string($conn, $item['gender']        ?? '');
//             $i_material      = mysqli_real_escape_string($conn, $item['material']      ?? '');
//             $i_shape         = mysqli_real_escape_string($conn, $item['shape']         ?? '');
//             $i_purchase_price = (float)($item['purchase_price'] ?? 0);
//             $i_sale_price     = (float)($item['sale_price']     ?? 0);

//             // Header-level Rx copied to each item row (legacy columns)
//             $i_re_sph  = mysqli_real_escape_string($conn, $item['re_sph']  ?? $re_sph);
//             $i_re_cyl  = mysqli_real_escape_string($conn, $item['re_cyl']  ?? $re_cyl);
//             $i_re_axis = mysqli_real_escape_string($conn, $item['re_axis'] ?? $re_axis);
//             $i_re_add  = mysqli_real_escape_string($conn, $item['re_add']  ?? $re_add);
//             $i_le_sph  = mysqli_real_escape_string($conn, $item['le_sph']  ?? $le_sph);
//             $i_le_cyl  = mysqli_real_escape_string($conn, $item['le_cyl']  ?? $le_cyl);
//             $i_le_axis = mysqli_real_escape_string($conn, $item['le_axis'] ?? $le_axis);
//             $i_le_add  = mysqli_real_escape_string($conn, $item['le_add']  ?? $le_add);

//             // ── Per-item DV/NV/ADD matrix (from modal Rx) ──
//             // If item has its own Rx (Lens type), use it; otherwise fall back to header values
//             $isLens = in_array($i_product_type, ['Lens', 'Contact Lens']);

//             $i_dv_re_sph  = mysqli_real_escape_string($conn, $item['dv_re_sph']  ?? ($isLens ? '' : $dv_re_sph));
//             $i_dv_re_cyl  = mysqli_real_escape_string($conn, $item['dv_re_cyl']  ?? ($isLens ? '' : $dv_re_cyl));
//             $i_dv_re_axis = mysqli_real_escape_string($conn, $item['dv_re_axis'] ?? ($isLens ? '' : $dv_re_axis));
//             $i_dv_re_pd   = mysqli_real_escape_string($conn, $item['dv_re_pd']   ?? ($isLens ? '' : $dv_re_pd));
//             $i_dv_re_va   = mysqli_real_escape_string($conn, $item['dv_re_va']   ?? ($isLens ? '' : $dv_re_va));
//             $i_dv_le_sph  = mysqli_real_escape_string($conn, $item['dv_le_sph']  ?? ($isLens ? '' : $dv_le_sph));
//             $i_dv_le_cyl  = mysqli_real_escape_string($conn, $item['dv_le_cyl']  ?? ($isLens ? '' : $dv_le_cyl));
//             $i_dv_le_axis = mysqli_real_escape_string($conn, $item['dv_le_axis'] ?? ($isLens ? '' : $dv_le_axis));
//             $i_dv_le_pd   = mysqli_real_escape_string($conn, $item['dv_le_pd']   ?? ($isLens ? '' : $dv_le_pd));
//             $i_dv_le_va   = mysqli_real_escape_string($conn, $item['dv_le_va']   ?? ($isLens ? '' : $dv_le_va));

//             $i_nv_re_sph  = mysqli_real_escape_string($conn, $item['nv_re_sph']  ?? ($isLens ? '' : $nv_re_sph));
//             $i_nv_re_cyl  = mysqli_real_escape_string($conn, $item['nv_re_cyl']  ?? ($isLens ? '' : $nv_re_cyl));
//             $i_nv_re_axis = mysqli_real_escape_string($conn, $item['nv_re_axis'] ?? ($isLens ? '' : $nv_re_axis));
//             $i_nv_re_pd   = mysqli_real_escape_string($conn, $item['nv_re_pd']   ?? ($isLens ? '' : $nv_re_pd));
//             $i_nv_re_va   = mysqli_real_escape_string($conn, $item['nv_re_va']   ?? ($isLens ? '' : $nv_re_va));
//             $i_nv_le_sph  = mysqli_real_escape_string($conn, $item['nv_le_sph']  ?? ($isLens ? '' : $nv_le_sph));
//             $i_nv_le_cyl  = mysqli_real_escape_string($conn, $item['nv_le_cyl']  ?? ($isLens ? '' : $nv_le_cyl));
//             $i_nv_le_axis = mysqli_real_escape_string($conn, $item['nv_le_axis'] ?? ($isLens ? '' : $nv_le_axis));
//             $i_nv_le_pd   = mysqli_real_escape_string($conn, $item['nv_le_pd']   ?? ($isLens ? '' : $nv_le_pd));
//             $i_nv_le_va   = mysqli_real_escape_string($conn, $item['nv_le_va']   ?? ($isLens ? '' : $nv_le_va));

//             $i_add_re_sph       = mysqli_real_escape_string($conn, $item['add_re_sph']         ?? ($isLens ? '' : $add_re_sph));
//             $i_add_le_sph       = mysqli_real_escape_string($conn, $item['add_le_sph']         ?? ($isLens ? '' : $add_le_sph));
//             $i_item_lens_type_note = mysqli_real_escape_string($conn, $item['lens_type_note']  ?? '');

//             $sql_i = "INSERT INTO store_details (
//                 transaction_id, account_id, account_name, product_id, master_data,
//                 product_type, product_code, barcode, name, brand, model_name,
//                 purchase_price, sale_price, quantity,
//                 color, size, gender, material, shape,
//                 transaction_date, delivery_date,
//                 gst_number, address, date_of_birth,
//                 refer_id, refer_name,
//                 re_sph,  re_cyl,  re_axis,  re_add,
//                 le_sph,  le_cyl,  le_axis,  le_add,
//                 dv_re_sph, dv_re_cyl, dv_re_axis, dv_re_pd, dv_re_va,
//                 dv_le_sph, dv_le_cyl, dv_le_axis, dv_le_pd, dv_le_va,
//                 nv_re_sph, nv_re_cyl, nv_re_axis, nv_re_pd, nv_re_va,
//                 nv_le_sph, nv_le_cyl, nv_le_axis, nv_le_pd, nv_le_va,
//                 add_re_sph, add_le_sph, item_lens_type_note
//             ) VALUES (
//                 '$t_id', $acc_id, '$acc_name', '$p_id', '$master_val',
//                 '$i_product_type', '$i_product_code', '$barcode', '$i_name', '$i_brand', '$i_model_name',
//                 '$i_purchase_price', '$i_sale_price', '$qty',
//                 '$i_color', '$i_size', '$i_gender', '$i_material', '$i_shape',
//                 '$date', '$del_date',
//                 '$gst', '$address', '$dob',
//                 $refer_id, '$refer_name',
//                 '$i_re_sph',  '$i_re_cyl',  '$i_re_axis',  '$i_re_add',
//                 '$i_le_sph',  '$i_le_cyl',  '$i_le_axis',  '$i_le_add',
//                 '$i_dv_re_sph',  '$i_dv_re_cyl',  '$i_dv_re_axis',  '$i_dv_re_pd',  '$i_dv_re_va',
//                 '$i_dv_le_sph',  '$i_dv_le_cyl',  '$i_dv_le_axis',  '$i_dv_le_pd',  '$i_dv_le_va',
//                 '$i_nv_re_sph',  '$i_nv_re_cyl',  '$i_nv_re_axis',  '$i_nv_re_pd',  '$i_nv_re_va',
//                 '$i_nv_le_sph',  '$i_nv_le_cyl',  '$i_nv_le_axis',  '$i_nv_le_pd',  '$i_nv_le_va',
//                 '$i_add_re_sph', '$i_add_le_sph', '$i_item_lens_type_note'
//             )";

//             if (!mysqli_query($conn, $sql_i))
//                 throw new Exception("Item insert failed [{$i_product_code}]: " . mysqli_error($conn));

//             // Decrease stock for non-manual products
//             if ($p_id > 0) {
//                 if (!mysqli_query($conn, "UPDATE products SET stock_quantity = stock_quantity - $qty WHERE id = $p_id"))
//                     throw new Exception("Stock update failed for product $p_id");
//             }
//         }

//         mysqli_commit($conn);
//         echo json_encode([
//             "status"  => "success",
//             "message" => "Sale completed. Account ID: $acc_id | Transaction ID: $t_id"
//         ]);

//     } catch (Exception $e) {
//         mysqli_rollback($conn);
//         echo json_encode(["status" => "error", "message" => $e->getMessage()]);
//     }
//     exit;
// }
if ($action == 'add_sale') {
    $data     = json_decode(file_get_contents("php://input"), true);
    $header   = $data['header'];
    $items    = $data['items'];
    $payments = $data['payments'] ?? [];
    $headerId = $header['id'] ?? null;

    mysqli_begin_transaction($conn);
    try {
        // ── Sanitize header fields ──────────────────────────────
        $acc_id    = (int)($header['account_id']    ?? 0);
        $acc_name  = mysqli_real_escape_string($conn, $header['account_name']  ?? '');
        $mobile    = mysqli_real_escape_string($conn, $header['mobile']        ?? '');
        $date      = mysqli_real_escape_string($conn, $header['date']          ?? date('Y-m-d'));
        $dob       = mysqli_real_escape_string($conn, $header['date_of_birth'] ?? '');
        $gst       = mysqli_real_escape_string($conn, $header['gst_number']    ?? '');
        $address   = mysqli_real_escape_string($conn, $header['address']       ?? '');
        $del_date  = mysqli_real_escape_string($conn, $header['delivery_date'] ?? '');
        $total     = (float)($header['total_amount'] ?? 0);
        $refer_id  = (int)($header['refer_id']       ?? 0);
        $refer_name = mysqli_real_escape_string($conn, $header['refer_name']   ?? '');
        $master_val = "sale";
        $age        = (int)($header['age'] ?? 0);
        $invoice_number = mysqli_real_escape_string($conn, $header['invoice_number'] ?? '');

        // ── Header-level prescription fields ────────────────────
        $re_sph  = mysqli_real_escape_string($conn, $header['re_sph']  ?? '');
        $re_cyl  = mysqli_real_escape_string($conn, $header['re_cyl']  ?? '');
        $re_axis = mysqli_real_escape_string($conn, $header['re_axis'] ?? '');
        $re_add  = mysqli_real_escape_string($conn, $header['re_add']  ?? '');
        $le_sph  = mysqli_real_escape_string($conn, $header['le_sph']  ?? '');
        $le_cyl  = mysqli_real_escape_string($conn, $header['le_cyl']  ?? '');
        $le_axis = mysqli_real_escape_string($conn, $header['le_axis'] ?? '');
        $le_add  = mysqli_real_escape_string($conn, $header['le_add']  ?? '');
        $pd_distance       = mysqli_real_escape_string($conn, $header['pd_distance']       ?? '');
        $prescription_note = mysqli_real_escape_string($conn, $header['prescription_note'] ?? '');

        // ── DV/NV/ADD matrix ────────────────────────────────────
        $dv_re_sph  = mysqli_real_escape_string($conn, $header['dv_re_sph']  ?? '');
        $dv_re_cyl  = mysqli_real_escape_string($conn, $header['dv_re_cyl']  ?? '');
        $dv_re_axis = mysqli_real_escape_string($conn, $header['dv_re_axis'] ?? '');
        $dv_re_pd   = mysqli_real_escape_string($conn, $header['dv_re_pd']   ?? '');
        $dv_re_va   = mysqli_real_escape_string($conn, $header['dv_re_va']   ?? '');
        $dv_le_sph  = mysqli_real_escape_string($conn, $header['dv_le_sph']  ?? '');
        $dv_le_cyl  = mysqli_real_escape_string($conn, $header['dv_le_cyl']  ?? '');
        $dv_le_axis = mysqli_real_escape_string($conn, $header['dv_le_axis'] ?? '');
        $dv_le_pd   = mysqli_real_escape_string($conn, $header['dv_le_pd']   ?? '');
        $dv_le_va   = mysqli_real_escape_string($conn, $header['dv_le_va']   ?? '');
        $nv_re_sph  = mysqli_real_escape_string($conn, $header['nv_re_sph']  ?? '');
        $nv_re_cyl  = mysqli_real_escape_string($conn, $header['nv_re_cyl']  ?? '');
        $nv_re_axis = mysqli_real_escape_string($conn, $header['nv_re_axis'] ?? '');
        $nv_re_pd   = mysqli_real_escape_string($conn, $header['nv_re_pd']   ?? '');
        $nv_re_va   = mysqli_real_escape_string($conn, $header['nv_re_va']   ?? '');
        $nv_le_sph  = mysqli_real_escape_string($conn, $header['nv_le_sph']  ?? '');
        $nv_le_cyl  = mysqli_real_escape_string($conn, $header['nv_le_cyl']  ?? '');
        $nv_le_axis = mysqli_real_escape_string($conn, $header['nv_le_axis'] ?? '');
        $nv_le_pd   = mysqli_real_escape_string($conn, $header['nv_le_pd']   ?? '');
        $nv_le_va   = mysqli_real_escape_string($conn, $header['nv_le_va']   ?? '');
        $add_re_sph     = mysqli_real_escape_string($conn, $header['add_re_sph']     ?? '');
        $add_r_cyl      = mysqli_real_escape_string($conn, $header['add_r_cyl']      ?? '');
        $add_r_axis     = mysqli_real_escape_string($conn, $header['add_r_axis']     ?? '');
        $add_r_pd       = mysqli_real_escape_string($conn, $header['add_r_pd']       ?? '');
        $add_r_va       = mysqli_real_escape_string($conn, $header['add_r_va']       ?? '');
        $add_l_sph      = mysqli_real_escape_string($conn, $header['add_l_sph']      ?? '');
        $add_l_cyl      = mysqli_real_escape_string($conn, $header['add_l_cyl']      ?? '');
        $add_l_axis     = mysqli_real_escape_string($conn, $header['add_l_axis']     ?? '');
        $add_l_pd       = mysqli_real_escape_string($conn, $header['add_l_pd']       ?? '');
        $add_l_va       = mysqli_real_escape_string($conn, $header['add_l_va']       ?? '');
        $lens_type_note = mysqli_real_escape_string($conn, $header['lens_type_note'] ?? '');

        // ── PAYMENT MAPPING ─────────────────────────────────────
        $cash_amount   = 0.00;
        $online_amount = 0.00;
        $online_modes  = [];

        foreach ($payments as $pmt) {
            $amt = (float)($pmt['amount'] ?? 0);
            if ($amt <= 0) continue;
            $is_cash = (
                (isset($pmt['mode_id'])   && (int)$pmt['mode_id']   === 1) ||
                (isset($pmt['mode_name']) && strtolower(trim($pmt['mode_name'])) === 'cash')
            );
            if ($is_cash) {
                $cash_amount += $amt;
            } else {
                $online_amount += $amt;
                $mode_name = mysqli_real_escape_string($conn, $pmt['mode_name'] ?? '');
                if ($mode_name) $online_modes[] = $mode_name;
            }
        }
        $cash_amount     = round($cash_amount,  2);
        $online_amount   = round($online_amount, 2);
        $online_mode_str = mysqli_real_escape_string($conn, implode(', ', $online_modes));

        // ── FINAL PAYMENT MAPPING ────────────────────────────────
        $final_payments      = $data['final_payments']    ?? [];
        $final_payment_date  = mysqli_real_escape_string($conn, $data['final_payment_date'] ?? '');
        $final_cash_amount   = 0.00;
        $final_online_amount = 0.00;
        $final_online_modes  = [];

        foreach ($final_payments as $pmt) {
            $amt = (float)($pmt['amount'] ?? 0);
            if ($amt <= 0) continue;
            $is_cash = (
                (isset($pmt['mode_id'])   && (int)$pmt['mode_id']   === 1) ||
                (isset($pmt['mode_name']) && strtolower(trim($pmt['mode_name'])) === 'cash')
            );
            if ($is_cash) {
                $final_cash_amount += $amt;
            } else {
                $final_online_amount += $amt;
                $fn = mysqli_real_escape_string($conn, $pmt['mode_name'] ?? '');
                if ($fn) $final_online_modes[] = $fn;
            }
        }
        $final_cash_amount   = round($final_cash_amount,   2);
        $final_online_amount = round($final_online_amount, 2);
        $final_online_str    = mysqli_real_escape_string($conn, implode(', ', $final_online_modes));

        // ── CHECK COMPANY GST SETTING (applies per-sale at save time) ──
        $gst_on = true;
        $comp_res = mysqli_query($conn, "SELECT gst_enabled FROM company_details LIMIT 1");
        if ($comp_res && $comp_row = mysqli_fetch_assoc($comp_res)) {
            $gst_on = ((int)$comp_row['gst_enabled'] !== 0);
        }

        // ── Account linking ─────────────────────────────────────
        if ($acc_id == 0 && !empty($mobile)) {
            $check = mysqli_query($conn, "SELECT id FROM accounts WHERE mobile = '$mobile'");
            if ($row = mysqli_fetch_assoc($check)) {
                $acc_id = $row['id'];
            } else {
                mysqli_query($conn, "INSERT INTO accounts 
                    (name, mobile, gst_number, address, date_of_birth, account_type, age) 
                    VALUES ('$acc_name', '$mobile', '$gst', '$address', '$dob', 'accounts', '$age')");
                $acc_id = mysqli_insert_id($conn);
            }
        }

        $old_doc = [];
        if ($headerId) {
            $r = mysqli_query($conn, "SELECT product_code, barcode, refer_id, refer_name
                                    FROM store_details
                                    WHERE transaction_id=" . (int)$headerId . "
                                    AND master_data='sale' AND refer_name <> ''");
            while ($o = mysqli_fetch_assoc($r)) {
                $old_doc[$o['barcode'] . '|' . $o['product_code']] = $o;
            }
        }

        // ── INSERT or UPDATE transaction_list ────────────────────
        if ($headerId) {
            $sql_h = "UPDATE transaction_list SET
                account_id=$acc_id, account_name='$acc_name', bill_number='$mobile',
                transaction_date='$date', delivery_date='$del_date', total_amount='$total',
                gst_number='$gst', address='$address', date_of_birth='$dob',
                master_data='$master_val', refer_id=$refer_id, refer_name='$refer_name',
                re_sph='$re_sph', re_cyl='$re_cyl', re_axis='$re_axis', re_add='$re_add',
                le_sph='$le_sph', le_cyl='$le_cyl', le_axis='$le_axis', le_add='$le_add',
                pd_distance='$pd_distance', prescription_note='$prescription_note',
                dv_re_sph='$dv_re_sph', dv_re_cyl='$dv_re_cyl', dv_re_axis='$dv_re_axis',
                dv_re_pd='$dv_re_pd', dv_re_va='$dv_re_va',
                dv_le_sph='$dv_le_sph', dv_le_cyl='$dv_le_cyl', dv_le_axis='$dv_le_axis',
                dv_le_pd='$dv_le_pd', dv_le_va='$dv_le_va',
                nv_re_sph='$nv_re_sph', nv_re_cyl='$nv_re_cyl', nv_re_axis='$nv_re_axis',
                nv_re_pd='$nv_re_pd', nv_re_va='$nv_re_va',
                nv_le_sph='$nv_le_sph', nv_le_cyl='$nv_le_cyl', nv_le_axis='$nv_le_axis',
                nv_le_pd='$nv_le_pd', nv_le_va='$nv_le_va',
                add_re_sph='$add_re_sph', add_le_sph='$add_l_sph',
                lens_type_note='$lens_type_note',
                cash=$cash_amount,
                online_payment_mode='$online_mode_str',
                online_cash=$online_amount,
                age=$age,
                invoice_number='$invoice_number',
                final_payment_date='$final_payment_date',
                final_cash=$final_cash_amount,
                final_online_cash=$final_online_amount,
                final_online_payment_mode='$final_online_str'
                WHERE id=$headerId";

            if (!mysqli_query($conn, $sql_h))
                throw new Exception("Header update failed: " . mysqli_error($conn));
            if (!mysqli_query($conn, "DELETE FROM store_details WHERE transaction_id=$headerId AND master_data='sale'"))
                throw new Exception("Clearing old items failed: " . mysqli_error($conn));
            $t_id = $headerId;

        } else {
            $sql_h = "INSERT INTO transaction_list (
                account_id, account_name, bill_number, transaction_date, delivery_date,
                total_amount, gst_number, address, date_of_birth, master_data,
                refer_id, refer_name,
                re_sph, re_cyl, re_axis, re_add,
                le_sph, le_cyl, le_axis, le_add,
                pd_distance, prescription_note,
                dv_re_sph, dv_re_cyl, dv_re_axis, dv_re_pd, dv_re_va,
                dv_le_sph, dv_le_cyl, dv_le_axis, dv_le_pd, dv_le_va,
                nv_re_sph, nv_re_cyl, nv_re_axis, nv_re_pd, nv_re_va,
                nv_le_sph, nv_le_cyl, nv_le_axis, nv_le_pd, nv_le_va,
                add_re_sph, add_le_sph, lens_type_note,
                cash, online_payment_mode, online_cash, age, invoice_number,
                final_payment_date, final_cash, final_online_cash, final_online_payment_mode,
                total_taxable_value, total_tax_value
            ) VALUES (
                $acc_id, '$acc_name', '$mobile', '$date', '$del_date',
                '$total', '$gst', '$address', '$dob', '$master_val',
                $refer_id, '$refer_name',
                '$re_sph', '$re_cyl', '$re_axis', '$re_add',
                '$le_sph', '$le_cyl', '$le_axis', '$le_add',
                '$pd_distance', '$prescription_note',
                '$dv_re_sph', '$dv_re_cyl', '$dv_re_axis', '$dv_re_pd', '$dv_re_va',
                '$dv_le_sph', '$dv_le_cyl', '$dv_le_axis', '$dv_le_pd', '$dv_le_va',
                '$nv_re_sph', '$nv_re_cyl', '$nv_re_axis', '$nv_re_pd', '$nv_re_va',
                '$nv_le_sph', '$nv_le_cyl', '$nv_le_axis', '$nv_le_pd', '$nv_le_va',
                '$add_re_sph', '$add_l_sph', '$lens_type_note',
                $cash_amount, '$online_mode_str', $online_amount, $age, '$invoice_number',
                '$final_payment_date', $final_cash_amount, $final_online_amount, '$final_online_str',
                0, 0
            )";

            if (!mysqli_query($conn, $sql_h))
                throw new Exception("Header insert failed: " . mysqli_error($conn));
            $t_id = mysqli_insert_id($conn);
        }

        // ── INSERT items into store_details ──────────────────────
        $grand_taxable = 0.00;
        $grand_tax     = 0.00;

        foreach ($items as $item) {
            $p_id    = (int)($item['product_id'] ?? 0);
            $qty     = (int)($item['qty']         ?? 0);
            $barcode = mysqli_real_escape_string($conn, $item['barcode'] ?? '');

            $i_product_type   = mysqli_real_escape_string($conn, $item['product_type']  ?? '');
            $i_product_code   = mysqli_real_escape_string($conn, $item['product_code']  ?? '');
            $i_name           = mysqli_real_escape_string($conn, $item['name']          ?? '');
            $i_brand          = mysqli_real_escape_string($conn, $item['brand']         ?? '');
            $i_model_name     = mysqli_real_escape_string($conn, $item['model_name']    ?? '');
            $i_color          = mysqli_real_escape_string($conn, $item['color']         ?? '');
            $i_size           = mysqli_real_escape_string($conn, $item['size']          ?? '');
            $i_gender         = mysqli_real_escape_string($conn, $item['gender']        ?? '');
            $i_material       = mysqli_real_escape_string($conn, $item['material']      ?? '');
            $i_shape          = mysqli_real_escape_string($conn, $item['shape']         ?? '');
            $i_purchase_price = (float)($item['purchase_price'] ?? 0);
            $i_sale_price     = (float)($item['sale_price']     ?? 0);

            // ── TAX CALCULATION (only if GST enabled for this sale) ──
            if ($gst_on) {
                $i_tax_rate = getTaxRate($i_product_type);
                [$i_tax, $i_taxable_value, $i_tax_value] = calcTax($i_sale_price, 1, $i_tax_rate);
                [, $i_total_taxable_value, $i_total_tax_value] = calcTax($i_sale_price, $qty, $i_tax_rate);
            } else {
                $i_tax = 0;
                $i_taxable_value = 0;
                $i_tax_value = 0;
                $i_total_taxable_value = 0;
                $i_total_tax_value = 0;
            }

            $grand_taxable += $i_total_taxable_value;
            $grand_tax     += $i_total_tax_value;
            // ── END TAX ─────────────────────────────────────────

            $i_re_sph  = mysqli_real_escape_string($conn, $item['re_sph']  ?? $re_sph);
            $i_re_cyl  = mysqli_real_escape_string($conn, $item['re_cyl']  ?? $re_cyl);
            $i_re_axis = mysqli_real_escape_string($conn, $item['re_axis'] ?? $re_axis);
            $i_re_add  = mysqli_real_escape_string($conn, $item['re_add']  ?? $re_add);
            $i_le_sph  = mysqli_real_escape_string($conn, $item['le_sph']  ?? $le_sph);
            $i_le_cyl  = mysqli_real_escape_string($conn, $item['le_cyl']  ?? $le_cyl);
            $i_le_axis = mysqli_real_escape_string($conn, $item['le_axis'] ?? $le_axis);
            $i_le_add  = mysqli_real_escape_string($conn, $item['le_add']  ?? $le_add);

            $isLens = in_array($i_product_type, ['Lens', 'Contact Lens']);

            $i_dv_re_sph  = mysqli_real_escape_string($conn, $item['dv_re_sph']  ?? ($isLens ? '' : $dv_re_sph));
            $i_dv_re_cyl  = mysqli_real_escape_string($conn, $item['dv_re_cyl']  ?? ($isLens ? '' : $dv_re_cyl));
            $i_dv_re_axis = mysqli_real_escape_string($conn, $item['dv_re_axis'] ?? ($isLens ? '' : $dv_re_axis));
            $i_dv_re_pd   = mysqli_real_escape_string($conn, $item['dv_re_pd']   ?? ($isLens ? '' : $dv_re_pd));
            $i_dv_re_va   = mysqli_real_escape_string($conn, $item['dv_re_va']   ?? ($isLens ? '' : $dv_re_va));
            $i_dv_le_sph  = mysqli_real_escape_string($conn, $item['dv_le_sph']  ?? ($isLens ? '' : $dv_le_sph));
            $i_dv_le_cyl  = mysqli_real_escape_string($conn, $item['dv_le_cyl']  ?? ($isLens ? '' : $dv_le_cyl));
            $i_dv_le_axis = mysqli_real_escape_string($conn, $item['dv_le_axis'] ?? ($isLens ? '' : $dv_le_axis));
            $i_dv_le_pd   = mysqli_real_escape_string($conn, $item['dv_le_pd']   ?? ($isLens ? '' : $dv_le_pd));
            $i_dv_le_va   = mysqli_real_escape_string($conn, $item['dv_le_va']   ?? ($isLens ? '' : $dv_le_va));
            $i_nv_re_sph  = mysqli_real_escape_string($conn, $item['nv_re_sph']  ?? ($isLens ? '' : $nv_re_sph));
            $i_nv_re_cyl  = mysqli_real_escape_string($conn, $item['nv_re_cyl']  ?? ($isLens ? '' : $nv_re_cyl));
            $i_nv_re_axis = mysqli_real_escape_string($conn, $item['nv_re_axis'] ?? ($isLens ? '' : $nv_re_axis));
            $i_nv_re_pd   = mysqli_real_escape_string($conn, $item['nv_re_pd']   ?? ($isLens ? '' : $nv_re_pd));
            $i_nv_re_va   = mysqli_real_escape_string($conn, $item['nv_re_va']   ?? ($isLens ? '' : $nv_re_va));
            $i_nv_le_sph  = mysqli_real_escape_string($conn, $item['nv_le_sph']  ?? ($isLens ? '' : $nv_le_sph));
            $i_nv_le_cyl  = mysqli_real_escape_string($conn, $item['nv_le_cyl']  ?? ($isLens ? '' : $nv_le_cyl));
            $i_nv_le_axis = mysqli_real_escape_string($conn, $item['nv_le_axis'] ?? ($isLens ? '' : $nv_le_axis));
            $i_nv_le_pd   = mysqli_real_escape_string($conn, $item['nv_le_pd']   ?? ($isLens ? '' : $nv_le_pd));
            $i_nv_le_va   = mysqli_real_escape_string($conn, $item['nv_le_va']   ?? ($isLens ? '' : $nv_le_va));
            $i_add_re_sph  = mysqli_real_escape_string($conn, $item['add_re_sph']  ?? ($isLens ? '' : $add_re_sph));
            $i_add_r_cyl   = mysqli_real_escape_string($conn, $item['add_r_cyl']   ?? '');
            $i_add_r_axis  = mysqli_real_escape_string($conn, $item['add_r_axis']  ?? '');
            $i_add_r_pd    = mysqli_real_escape_string($conn, $item['add_r_pd']    ?? '');
            $i_add_r_va    = mysqli_real_escape_string($conn, $item['add_r_va']    ?? '');
            $i_add_l_sph   = mysqli_real_escape_string($conn, $item['add_l_sph']   ?? ($isLens ? '' : $add_l_sph));
            $i_add_l_cyl   = mysqli_real_escape_string($conn, $item['add_l_cyl']   ?? '');
            $i_add_l_axis  = mysqli_real_escape_string($conn, $item['add_l_axis']  ?? '');
            $i_add_l_pd    = mysqli_real_escape_string($conn, $item['add_l_pd']    ?? '');
            $i_add_l_va    = mysqli_real_escape_string($conn, $item['add_l_va']    ?? '');
            $i_item_lens_type_note = mysqli_real_escape_string($conn, $item['lens_type_note'] ?? '');
            $i_refractive_index    = mysqli_real_escape_string($conn, $item['refractive_index'] ?? '');
            $lens_type             = mysqli_real_escape_string($conn, $item['lens_type'] ?? '');
            $i_rate     = (float)($item['rate']     ?? 0);
            $i_disc_per = (float)($item['disc_per'] ?? 0);
            $i_disc_amt = (float)($item['disc_amt'] ?? 0);

            $i_refer_id = (int)($item['item_refer_id'] ?? 0);
            if ($i_refer_id <= 0) $i_refer_id = (int)($item['refer_id'] ?? 0);

            $i_refer_name = trim($item['item_refer_name'] ?? '');
            if ($i_refer_name === '') $i_refer_name = trim($item['refer_name'] ?? '');

            // fallback: reuse the doctor that was saved before this edit
            $key = ($item['barcode'] ?? '') . '|' . ($item['product_code'] ?? '');
            if ($i_refer_name === '' && isset($old_doc[$key])) {
                $i_refer_id   = (int)$old_doc[$key]['refer_id'];
                $i_refer_name = $old_doc[$key]['refer_name'];
            }
            if ($i_refer_name === '') {
                $i_refer_id   = $refer_id;
                $i_refer_name = $refer_name;
            }
            $i_refer_name = mysqli_real_escape_string($conn, $i_refer_name);

            $sql_i = "INSERT INTO store_details (
                transaction_id, account_id, account_name, product_id, master_data,
                product_type, product_code, barcode, name, brand, model_name,
                purchase_price, sale_price, quantity,
                color, size, gender, material, shape,
                transaction_date, delivery_date,
                gst_number, address, date_of_birth,
                refer_id, refer_name,
                re_sph,  re_cyl,  re_axis,  re_add,
                le_sph,  le_cyl,  le_axis,  le_add,
                dv_re_sph, dv_re_cyl, dv_re_axis, dv_re_pd, dv_re_va,
                dv_le_sph, dv_le_cyl, dv_le_axis, dv_le_pd, dv_le_va,
                nv_re_sph, nv_re_cyl, nv_re_axis, nv_re_pd, nv_re_va,
                nv_le_sph, nv_le_cyl, nv_le_axis, nv_le_pd, nv_le_va,
                add_re_sph, add_r_cyl, add_r_axis, add_r_pd, add_r_va,
                add_l_sph, add_l_cyl, add_l_axis, add_l_pd, add_l_va,
                item_lens_type_note,
                cash, online_payment_mode, online_cash,
                refractive_index, age, rate, disc_per, disc_amt, lens_type,
                invoice_number,
                final_payment_date, final_cash, final_online_cash, final_online_payment_mode,
                tax, taxable_value, tax_value, total_taxable_value, total_tax_value
            ) VALUES (
                '$t_id', $acc_id, '$acc_name', '$p_id', '$master_val',
                '$i_product_type', '$i_product_code', '$barcode', '$i_name', '$i_brand', '$i_model_name',
                '$i_purchase_price', '$i_sale_price', '$qty',
                '$i_color', '$i_size', '$i_gender', '$i_material', '$i_shape',
                '$date', '$del_date',
                '$gst', '$address', '$dob',
                $i_refer_id, '$i_refer_name',
                '$i_re_sph',  '$i_re_cyl',  '$i_re_axis',  '$i_re_add',
                '$i_le_sph',  '$i_le_cyl',  '$i_le_axis',  '$i_le_add',
                '$i_dv_re_sph', '$i_dv_re_cyl', '$i_dv_re_axis', '$i_dv_re_pd', '$i_dv_re_va',
                '$i_dv_le_sph', '$i_dv_le_cyl', '$i_dv_le_axis', '$i_dv_le_pd', '$i_dv_le_va',
                '$i_nv_re_sph', '$i_nv_re_cyl', '$i_nv_re_axis', '$i_nv_re_pd', '$i_nv_re_va',
                '$i_nv_le_sph', '$i_nv_le_cyl', '$i_nv_le_axis', '$i_nv_le_pd', '$i_nv_le_va',
                '$i_add_re_sph', '$i_add_r_cyl', '$i_add_r_axis', '$i_add_r_pd', '$i_add_r_va',
                '$i_add_l_sph', '$i_add_l_cyl', '$i_add_l_axis', '$i_add_l_pd', '$i_add_l_va',
                '$i_item_lens_type_note',
                $cash_amount, '$online_mode_str', $online_amount,
                '$i_refractive_index', $age, '$i_rate', '$i_disc_per', '$i_disc_amt', '$lens_type',
                '$invoice_number',
                '$final_payment_date', $final_cash_amount, $final_online_amount, '$final_online_str',
                $i_tax, $i_taxable_value, $i_tax_value, $i_total_taxable_value, $i_total_tax_value
            )";

            if (!mysqli_query($conn, $sql_i))
                throw new Exception("Item insert failed [{$i_product_code}]: " . mysqli_error($conn));

            if ($p_id > 0) {
                if (!mysqli_query($conn, "UPDATE products SET stock_quantity = stock_quantity - $qty WHERE id = $p_id"))
                    throw new Exception("Stock update failed for product $p_id");
            }
        }

 // ── UPDATE header with grand tax totals ──────────────────
        $grand_taxable = round($grand_taxable, 2);
        $grand_tax     = round($grand_tax,     2);
        if (!mysqli_query($conn, "UPDATE transaction_list SET 
            total_taxable_value = $grand_taxable,
            total_tax_value     = $grand_tax
            WHERE id = $t_id"))
            throw new Exception("Tax totals update failed: " . mysqli_error($conn));

        // ── Save doctor on the sale header too ──
        mysqli_query($conn, "UPDATE transaction_list SET
            refer_name = COALESCE((SELECT refer_name FROM store_details
                                   WHERE transaction_id=$t_id AND master_data='sale' AND refer_name<>'' LIMIT 1), ''),
            refer_id   = COALESCE((SELECT refer_id FROM store_details
                                   WHERE transaction_id=$t_id AND master_data='sale' AND refer_name<>'' LIMIT 1), 0)
            WHERE id = $t_id");

        if ($gst_on) {
            $sale_message = "Sale completed. Transaction ID: $t_id | Cash: ₹$cash_amount | Online ($online_mode_str): ₹$online_amount | Total: ₹$total | Taxable: ₹$grand_taxable | GST: ₹$grand_tax";
        } else {
            $sale_message = "Sale completed. Transaction ID: $t_id | Cash: ₹$cash_amount | Online ($online_mode_str): ₹$online_amount | Total: ₹$total";
        }

        mysqli_commit($conn);
        echo json_encode([
            "status"  => "success",
            "message" => $sale_message
        ]);

    } catch (Exception $e) {
        mysqli_rollback($conn);
        echo json_encode(["status" => "error", "message" => $e->getMessage()]);
    }
    exit;
}

// --- FETCH SALES REPORT ---
if ($action == 'get_sales_report') {
    $from = mysqli_real_escape_string($conn, $_GET['from']);
    $to = mysqli_real_escape_string($conn, $_GET['to']);
    
    $sql = "SELECT * FROM transaction_list 
            WHERE master_data = 'sale' AND transaction_date BETWEEN '$from' AND '$to' 
            ORDER BY id DESC";
            
    $result = mysqli_query($conn, $sql);
    echo json_encode(mysqli_fetch_all($result, MYSQLI_ASSOC));
}

// --- GET FULL INVOICE DETAILS ---
if ($action == 'get_invoice_data') {
    $id = (int)$_GET['id'];
    
    $header = mysqli_fetch_assoc(mysqli_query($conn, "SELECT * FROM transaction_list WHERE id = $id"));
    $items = mysqli_fetch_all(mysqli_query($conn, "SELECT * FROM store_details WHERE transaction_id = $id"), MYSQLI_ASSOC);
    
    echo json_encode(["header" => $header, "items" => $items]);
}

// --- GET INVOICE DATA ONLY IF CUSTOMER MOBILE MATCHES ---
if ($action == 'get_invoice_data_secure') {
    $id      = (int)($_GET['id'] ?? 0);
    $entered = substr(preg_replace('/\D/', '', $_GET['mobile'] ?? ''), -10);

    $hres   = mysqli_query($conn, "SELECT * FROM transaction_list WHERE id = $id AND master_data = 'sale' LIMIT 1");
    $header = $hres ? mysqli_fetch_assoc($hres) : null;
    $stored = $header ? substr(preg_replace('/\D/', '', $header['bill_number'] ?? ''), -10) : '';

    // Same message for "no such bill" and "wrong number" so ids cannot be probed
    if (!$header || strlen($entered) < 10 || strlen($stored) < 10 || !hash_equals($stored, $entered)) {
        echo json_encode(["status" => "error", "message" => "Mobile number does not match this invoice."]);
        exit;
    }

    $items = mysqli_fetch_all(mysqli_query($conn, "SELECT * FROM store_details WHERE transaction_id = $id"), MYSQLI_ASSOC);
    echo json_encode(["status" => "success", "header" => $header, "items" => $items]);
    exit;
}

// --- FETCH SINGLE SALE FOR EDITING ---
// if ($action == 'get_sale_details') {
//     $id = (int)$_GET['id'];
    
//     // Get Header (Customer info)
//     $header_res = mysqli_query($conn, "SELECT * FROM transaction_list WHERE id = $id AND master_data = 'sale'");
//     $header = mysqli_fetch_assoc($header_res);
    
//     // Get Items (Product rows)
//     $items_res = mysqli_query($conn, "SELECT * FROM store_details WHERE transaction_id = $id AND master_data = 'sale'");
//     $items = mysqli_fetch_all($items_res, MYSQLI_ASSOC);
    
//     echo json_encode(["header" => $header, "items" => $items]);
//     exit;
// }
if ($action == 'get_sale_details') {
    $id = (int)($_GET['id'] ?? 0);

    // Header
    $header_res = mysqli_query($conn, "SELECT * FROM transaction_list WHERE id = $id AND master_data = 'sale'");
    $header     = mysqli_fetch_assoc($header_res);

    // Items
    $items_res  = mysqli_query($conn, "SELECT * FROM store_details WHERE transaction_id = $id AND master_data = 'sale'");
    $items      = mysqli_fetch_all($items_res, MYSQLI_ASSOC);

    // ── Reconstruct payments array from cash / online columns ──
    $payments = [];

    if (!empty($header)) {
        $cash_val     = (float)($header['cash']                ?? 0);
        $online_val   = (float)($header['online_cash']         ?? 0);
        $online_modes = trim($header['online_payment_mode']    ?? '');

        if ($cash_val > 0) {
            $payments[] = [
                'mode_id'   => 1,
                'mode_name' => 'Cash',
                'mode_icon' => '💵',
                'amount'    => $cash_val
            ];
        }

        if ($online_val > 0 && $online_modes !== '') {
            // online_payment_mode stores e.g. "Google Pay" or "PhonePe, Card"
            // Split so we can show each mode separately in the UI
            $mode_parts = array_map('trim', explode(',', $online_modes));

            // Try to match each mode name back to a payment_modes row to get its icon + id
            foreach ($mode_parts as $mode_name) {
                if ($mode_name === '') continue;

                $escaped = mysqli_real_escape_string($conn, $mode_name);
                $mres    = mysqli_query($conn, "SELECT id, name, icon FROM payment_modes WHERE name = '$escaped' LIMIT 1");
                $mrow    = $mres ? mysqli_fetch_assoc($mres) : null;

                $payments[] = [
                    'mode_id'   => $mrow ? (int)$mrow['id'] : 99,
                    'mode_name' => $mrow ? $mrow['name']    : $mode_name,
                    'mode_icon' => $mrow ? $mrow['icon']    : '📱',
                    // If multiple modes, we can't split the amount per mode (not stored separately)
                    // So first mode gets full amount, rest get 0 — user can adjust if editing
                    'amount'    => $online_val
                ];
                break; // Only add first matched mode with the full online amount
                       // If you need multi-mode split, a separate table would be needed
            }
        }
    }

    echo json_encode([
        "header"   => $header,
        "items"    => $items,
        "payments" => $payments
    ]);
    exit;
}
// --- GET FULL PURCHASE INVOICE DATA ---
if ($action == 'get_purchase_invoice_data') {
    $id = (int)$_GET['id'];
    $header = mysqli_fetch_assoc(mysqli_query($conn, "SELECT * FROM transaction_list WHERE id = $id AND master_data = 'purchase'"));
    $items = mysqli_fetch_all(mysqli_query($conn, "SELECT * FROM store_details WHERE transaction_id = $id"), MYSQLI_ASSOC);
    echo json_encode(["header" => $header, "items" => $items]);
    exit;
}
// --- GET STOCK INVENTORY REPORT ---
if ($action == 'get_stock_report') {
    // COALESCE ensures null values never break JSON parsing
    $sql = "SELECT 
                COALESCE(product_code, 'N/A') AS product_code, 
                COALESCE(MAX(product_type), 'Others') AS product_type, 
                COALESCE(MAX(brand), '-') AS brand, 
                COALESCE(SUM(CASE WHEN master_data = 'purchase' THEN quantity ELSE -quantity END), 0) AS current_stock,
                COALESCE(MAX(purchase_price), 0) AS last_purchase_price,
                COALESCE(MAX(sale_price), 0) AS last_sale_price,name
            FROM store_details 
            WHERE product_code IS NOT NULL AND product_code != ''
            GROUP BY product_code, product_type
            ORDER BY product_code ASC";
            
    $result = mysqli_query($conn, $sql);
    
    if (!$result) {
        echo json_encode(["status" => "error", "message" => mysqli_error($conn)]);
        exit;
    }
    
    $report = mysqli_fetch_all($result, MYSQLI_ASSOC);
    echo json_encode($report);
    exit;
}
// --- ACCOUNTS / CUSTOMER MASTER ---

if ($action == 'get_accounts') {
    $sql = "SELECT * FROM accounts ORDER BY id DESC";
    $res = mysqli_query($conn, $sql);
    echo json_encode(mysqli_fetch_all($res, MYSQLI_ASSOC));
    exit;
}

if ($action == 'save_account') {
    $data = json_decode(file_get_contents("php://input"), true);
    $id = isset($data['id']) ? (int)$data['id'] : 0;
    
    $acc_type = mysqli_real_escape_string($conn, $data['account_type'] ?? 'accounts');
    $name = mysqli_real_escape_string($conn, $data['name'] ?? '');
    $mobile = mysqli_real_escape_string($conn, $data['mobile'] ?? '');
    $email = mysqli_real_escape_string($conn, $data['email'] ?? '');
    $dob = mysqli_real_escape_string($conn, $data['date_of_birth'] ?? '');
    $gst = mysqli_real_escape_string($conn, $data['gst_number'] ?? '');
    $address = mysqli_real_escape_string($conn, $data['address'] ?? '');

    if ($id > 0) {
        $sql = "UPDATE accounts SET 
                account_type='$acc_type', name='$name', mobile='$mobile', email='$email', 
                date_of_birth='$dob', gst_number='$gst', address='$address' 
                WHERE id=$id";
    } else {
        $sql = "INSERT INTO accounts (account_type, name, mobile, email, date_of_birth, gst_number, address) 
                VALUES ('$acc_type', '$name', '$mobile', '$email', '$dob', '$gst', '$address')";
    }

    if (mysqli_query($conn, $sql)) {
        echo json_encode(["status" => "success", "message" => "Account saved successfully"]);
    } else {
        echo json_encode(["status" => "error", "message" => mysqli_error($conn)]);
    }
    exit;
}

if ($action == 'delete_account') {
    $id = (int)$_GET['id'];
    mysqli_query($conn, "DELETE FROM accounts WHERE id=$id");
    echo json_encode(["status" => "success"]);
    exit;
}
// --- GET BARCODE REPORT (Filtered for Purchase Only) ---
if ($action == 'get_barcode_report') {
    $from = mysqli_real_escape_string($conn, $_GET['from']);
    $to = mysqli_real_escape_string($conn, $_GET['to']);

    // Added master_data = 'purchase' condition
    $sql = "SELECT id, barcode, name, product_code, brand, purchase_price, sale_price, transaction_date 
            FROM store_details 
            WHERE master_data = 'purchase' 
            AND transaction_date BETWEEN '$from' AND '$to' 
            AND barcode != '' 
            ORDER BY id DESC";
            
    $res = mysqli_query($conn, $sql);
    echo json_encode(mysqli_fetch_all($res, MYSQLI_ASSOC));
    exit;
}

// --- GET SINGLE STORE ITEM DETAIL (For Barcode Printing - Filtered for Purchase Only) ---
if ($action == 'get_store_item_detail') {
    if (isset($_GET['id'])) {
        $id = (int)$_GET['id'];
        
        // Added master_data = 'purchase' condition for extra security
        $sql = "SELECT id, barcode, name, product_code, brand, sale_price 
                FROM store_details 
                WHERE id = $id 
                AND master_data = 'purchase' 
                LIMIT 1";
                
        $res = mysqli_query($conn, $sql);
        
        if ($res && mysqli_num_rows($res) > 0) {
            echo json_encode(mysqli_fetch_assoc($res));
        } else {
            echo json_encode(["status" => "error", "message" => "Purchase item not found"]);
        }
    } else {
        echo json_encode(["status" => "error", "message" => "No ID provided"]);
    }
    exit;
}
// if ($action == 'save_product_with_purchase') {
//     $data = json_decode(file_get_contents('php://input'), true);
//     mysqli_begin_transaction($conn);
//     try {
//         $product_type   = mysqli_real_escape_string($conn, $data['product_type'] ?? 'Frame');
//         $name           = mysqli_real_escape_string($conn, $data['name'] ?? '');
//         $product_code   = mysqli_real_escape_string($conn, $data['product_code'] ?? '');
//         $brand          = mysqli_real_escape_string($conn, $data['brand'] ?? '');
//         $model_name     = mysqli_real_escape_string($conn, $data['model_name'] ?? '');
//         $color          = mysqli_real_escape_string($conn, $data['color'] ?? '');
//         $size           = mysqli_real_escape_string($conn, $data['size'] ?? '');
//         $material       = mysqli_real_escape_string($conn, $data['material'] ?? '');
//         $shape          = mysqli_real_escape_string($conn, $data['shape'] ?? '');
//         $lens_type      = mysqli_real_escape_string($conn, $data['lens_type'] ?? '');
// 		$refractive_index = mysqli_real_escape_string($conn, $data['refractive_index'] ?? ''); // <-- Add this
//         $volume         = mysqli_real_escape_string($conn, $data['volume'] ?? '');
//         $product_notes  = mysqli_real_escape_string($conn, $data['product_notes'] ?? '');
//         $purchase_price = (float)($data['purchase_price'] ?? 0);
//         $sale_price     = (float)($data['sale_price'] ?? 0);
//         $qty            = (int)($data['qty'] ?? 1);
//         $barcode        = mysqli_real_escape_string($conn, $data['barcode'] ?? '');
//         $date           = mysqli_real_escape_string($conn, $data['date'] ?? date('Y-m-d'));

//         // STEP 1: Upsert into products table
//         $check = mysqli_query($conn, "SELECT id FROM products WHERE product_code = '$product_code' LIMIT 1");
//         if (mysqli_num_rows($check) > 0) {
//             $prod_row   = mysqli_fetch_assoc($check);
//             $product_id = $prod_row['id'];
//             mysqli_query($conn, "UPDATE products SET 
//                 name='$name', brand='$brand', model_name='$model_name', color='$color', size='$size',
//                 material='$material',refractive_index='$refractive_index', shape='$shape', purchase_price='$purchase_price', sale_price='$sale_price',
//                 stock_quantity = stock_quantity + $qty
//                 WHERE id=$product_id");
//         } else {
//             $sql_p = "INSERT INTO products 
//                 (product_type, name, product_code, brand, model_name, color, size, material, shape, 
//                  purchase_price, sale_price, stock_quantity,refractive_index)
//                 VALUES ('$product_type','$name','$product_code','$brand','$model_name','$color','$size',
//                         '$material','$shape','$purchase_price','$sale_price','$qty','$refractive_index')";
//             if (!mysqli_query($conn, $sql_p)) throw new Exception("Product insert failed: " . mysqli_error($conn));
//             $product_id = mysqli_insert_id($conn);
//         }

//         // STEP 2: Insert a real transaction_list row (master_data = 'purchase')
//         $sql_t = "INSERT INTO transaction_list 
//                   (account_id, account_name, bill_number, transaction_date, total_amount, master_data)
//                   VALUES (0, 'MANUAL ENTRY', '', '$date', " . ($purchase_price * $qty) . ", 'purchase')";
//         if (!mysqli_query($conn, $sql_t)) throw new Exception("Transaction header failed: " . mysqli_error($conn));
//         $transaction_id = mysqli_insert_id($conn);

//         // STEP 3: Insert into store_details using the real transaction_id
//         $sql_s = "INSERT INTO store_details 
//             (transaction_id, account_id, account_name, product_id, master_data, product_type, product_code, 
//              barcode, name, brand, model_name, purchase_price, sale_price, quantity, color, size, 
//              material, shape, transaction_date,refractive_index)
//             VALUES ($transaction_id, 0, 'MANUAL ENTRY', $product_id, 'purchase', '$product_type', '$product_code', 
//             '$barcode', '$name', '$brand', '$model_name', '$purchase_price', '$sale_price', '$qty', 
//             '$color', '$size', '$material', '$shape', '$date','$refractive_index')";
//         if (!mysqli_query($conn, $sql_s)) throw new Exception("Store insert failed: " . mysqli_error($conn));

//         $store_id = mysqli_insert_id($conn);
//         mysqli_commit($conn);
//         echo json_encode([
//             "status"         => "success",
//             "product_id"     => $product_id,
//             "store_id"       => $store_id,
//             "transaction_id" => $transaction_id,
//             "message"        => "Product saved successfully"
//         ]);
//     } catch (Exception $e) {
//         mysqli_rollback($conn);
//         echo json_encode(["status" => "error", "message" => $e->getMessage()]);
//     }
//     exit;
// }
if ($action == 'save_product_with_purchase') {
    $data  = json_decode(file_get_contents('php://input'), true);
    $items = $data['items'] ?? [];
    $date  = mysqli_real_escape_string($conn, $data['date'] ?? date('Y-m-d'));

    if (empty($items)) {
        echo json_encode(["status" => "error", "message" => "No items provided"]);
        exit;
    }

    mysqli_begin_transaction($conn);
    try {
        $total_amount  = 0;
        $saved_items   = [];

        // ── STEP 1: Upsert each product into products table ──────
        foreach ($items as $item) {
            $product_type     = mysqli_real_escape_string($conn, $item['product_type']     ?? 'Frame');
            $name             = mysqli_real_escape_string($conn, $item['name']             ?? '');
            $product_code     = mysqli_real_escape_string($conn, $item['product_code']     ?? '');
            $brand            = mysqli_real_escape_string($conn, $item['brand']            ?? '');
            $model_name       = mysqli_real_escape_string($conn, $item['model_name']       ?? '');
            $color            = mysqli_real_escape_string($conn, $item['color']            ?? '');
            $size             = mysqli_real_escape_string($conn, $item['size']             ?? '');
            $material         = mysqli_real_escape_string($conn, $item['material']         ?? '');
            $shape            = mysqli_real_escape_string($conn, $item['shape']            ?? '');
            $lens_type        = mysqli_real_escape_string($conn, $item['lens_type']        ?? '');
            $refractive_index = mysqli_real_escape_string($conn, $item['refractive_index'] ?? '');
            $volume           = mysqli_real_escape_string($conn, $item['volume']           ?? '');
            $product_notes    = mysqli_real_escape_string($conn, $item['product_notes']    ?? '');
            $purchase_price   = (float)($item['purchase_price'] ?? 0);
            $sale_price       = (float)($item['sale_price']     ?? 0);
            $qty              = (int)($item['qty']              ?? 1);
            $barcode          = mysqli_real_escape_string($conn, $item['barcode']          ?? '');

            $check = mysqli_query($conn,
                "SELECT id FROM products
                 WHERE product_code = '$product_code'
                 AND product_type = '$product_type' LIMIT 1");

            if (mysqli_num_rows($check) > 0) {
                $prod_row   = mysqli_fetch_assoc($check);
                $product_id = $prod_row['id'];
                mysqli_query($conn, "UPDATE products SET
                    name='$name', brand='$brand', model_name='$model_name',
                    color='$color', size='$size', material='$material',
                    refractive_index='$refractive_index', shape='$shape',
                    purchase_price='$purchase_price', sale_price='$sale_price',
                    stock_quantity = stock_quantity + $qty
                    WHERE id = $product_id");
            } else {
                $sql_p = "INSERT INTO products
                    (product_type, name, product_code, brand, model_name,
                     color, size, material, shape,
                     purchase_price, sale_price, stock_quantity, refractive_index)
                    VALUES
                    ('$product_type','$name','$product_code','$brand','$model_name',
                     '$color','$size','$material','$shape',
                     '$purchase_price','$sale_price','$qty','$refractive_index')";
                if (!mysqli_query($conn, $sql_p))
                    throw new Exception("Product insert failed: " . mysqli_error($conn));
                $product_id = mysqli_insert_id($conn);
            }

            $total_amount += $purchase_price * $qty;

            $saved_items[] = [
                'product_id'       => $product_id,
                'product_type'     => $product_type,
                'product_code'     => $product_code,
                'name'             => $name,
                'brand'            => $brand,
                'model_name'       => $model_name,
                'color'            => $color,
                'size'             => $size,
                'material'         => $material,
                'shape'            => $shape,
                'lens_type'        => $lens_type,
                'refractive_index' => $refractive_index,
                'barcode'          => $barcode,
                'purchase_price'   => $purchase_price,
                'sale_price'       => $sale_price,
                'qty'              => $qty,
            ];
        }

        // ── STEP 2: ONE transaction header for all items ─────────
        $sql_t = "INSERT INTO transaction_list
                  (account_id, account_name, bill_number, transaction_date,
                   total_amount, master_data,
                   total_taxable_value, total_tax_value)
                  VALUES
                  (0, 'MANUAL ENTRY', '', '$date',
                   $total_amount, 'purchase',
                   0, 0)";
        if (!mysqli_query($conn, $sql_t))
            throw new Exception("Transaction header failed: " . mysqli_error($conn));
        $transaction_id = mysqli_insert_id($conn);


                $gst_on = true;
        $comp_res = mysqli_query($conn, "SELECT gst_enabled FROM company_details LIMIT 1");
        if ($comp_res && $comp_row = mysqli_fetch_assoc($comp_res)) {
            $gst_on = ((int)$comp_row['gst_enabled'] !== 0);
        }

        // ── STEP 3: Insert ALL items with tax into store_details ─
        $store_ids     = [];
        $grand_taxable = 0.00;
        $grand_tax     = 0.00;

        foreach ($saved_items as $si) {
            // Tax calculation per item
            if ($gst_on) {
                $si_tax_rate = getTaxRate($si['product_type']);
                [$si_tax, $si_taxable_val, $si_tax_val] = calcTax($si['purchase_price'], 1,          $si_tax_rate);
                [, $si_total_taxable, $si_total_tax]    = calcTax($si['purchase_price'], $si['qty'], $si_tax_rate);
            } else {
                $si_tax = 0; $si_taxable_val = 0; $si_tax_val = 0;
                $si_total_taxable = 0; $si_total_tax = 0;
            }
            $grand_taxable += $si_total_taxable;
            $grand_tax     += $si_total_tax;

            $sql_s = "INSERT INTO store_details
                (transaction_id, account_id, account_name, product_id, master_data,
                 product_type, product_code, barcode, name, brand, model_name,
                 purchase_price, sale_price, quantity,
                 color, size, material, shape,
                 transaction_date, refractive_index,
                 tax, taxable_value, tax_value,
                 total_taxable_value, total_tax_value)
                VALUES
                ($transaction_id, 0, 'MANUAL ENTRY', {$si['product_id']}, 'purchase',
                 '{$si['product_type']}', '{$si['product_code']}', '{$si['barcode']}',
                 '{$si['name']}', '{$si['brand']}', '{$si['model_name']}',
                 '{$si['purchase_price']}', '{$si['sale_price']}', '{$si['qty']}',
                 '{$si['color']}', '{$si['size']}',
                 '{$si['material']}', '{$si['shape']}',
                 '$date', '{$si['refractive_index']}',
                 $si_tax, $si_taxable_val, $si_tax_val,
                 $si_total_taxable, $si_total_tax)";

            if (!mysqli_query($conn, $sql_s))
                throw new Exception("Store insert failed for {$si['product_code']}: " . mysqli_error($conn));
            $store_ids[] = mysqli_insert_id($conn);
        }

        // ── STEP 4: Update header with grand tax totals ──────────
        $grand_taxable = round($grand_taxable, 2);
        $grand_tax     = round($grand_tax,     2);
        if (!mysqli_query($conn, "UPDATE transaction_list SET
            total_taxable_value = $grand_taxable,
            total_tax_value     = $grand_tax
            WHERE id = $transaction_id"))
            throw new Exception("Tax totals update failed: " . mysqli_error($conn));

        mysqli_commit($conn);
        echo json_encode([
            "status"         => "success",
            "transaction_id" => $transaction_id,
            "store_ids"      => $store_ids,
            "saved_items"    => $saved_items,
            "message"        => "Products saved. Taxable: ₹$grand_taxable | GST: ₹$grand_tax"
        ]);

    } catch (Exception $e) {
        mysqli_rollback($conn);
        echo json_encode(["status" => "error", "message" => $e->getMessage()]);
    }
    exit;
}
// --- GET PAYMENT MODES ---
if ($action == 'get_payment_modes') {
    $sql = "SELECT * FROM payment_modes WHERE is_active = 1 ORDER BY sort_order ASC";
    $res = mysqli_query($conn, $sql);
    echo json_encode(mysqli_fetch_all($res, MYSQLI_ASSOC));
    exit;
}

// --- SAVE PAYMENT MODE (ADD OR UPDATE) ---
if ($action == 'save_payment_mode') {
    $data = json_decode(file_get_contents('php://input'), true);
    $id         = (int)($data['id'] ?? 0);
    $name       = mysqli_real_escape_string($conn, $data['name']       ?? '');
    $icon       = mysqli_real_escape_string($conn, $data['icon']       ?? '💳');
    $is_active  = (int)($data['is_active']  ?? 1);
    $sort_order = (int)($data['sort_order'] ?? 0);

    if ($id > 0) {
        $sql = "UPDATE payment_modes SET name='$name', icon='$icon', is_active=$is_active, sort_order=$sort_order WHERE id=$id";
    } else {
        $sql = "INSERT INTO payment_modes (name, icon, is_active, sort_order) VALUES ('$name', '$icon', $is_active, $sort_order)";
    }

    if (mysqli_query($conn, $sql)) {
        echo json_encode(["status" => "success", "message" => "Payment mode saved"]);
    } else {
        echo json_encode(["status" => "error", "message" => mysqli_error($conn)]);
    }
    exit;
}

// --- DELETE PAYMENT MODE ---
if ($action == 'delete_payment_mode') {
    $id = (int)$_GET['id'];
    mysqli_query($conn, "DELETE FROM payment_modes WHERE id=$id");
    echo json_encode(["status" => "success"]);
    exit;
}
// if ($action == 'get_next_invoice_id') {
//     $result = mysqli_query($conn, "SELECT MAX(invoice_number) as max_id FROM transaction_list");
//     $row = mysqli_fetch_assoc($result);
//     $next_id = ($row['max_id'] ?? 0) + 1;
//     echo json_encode(['next_id' => $next_id]);
//     exit;
// }
if ($action == 'get_next_invoice_id') {
    // 1. Get the count of 'sale' transactions
    $query = "SELECT COUNT(id) as total_sales FROM `transaction_list` WHERE master_data='sale'";
    $result = mysqli_query($conn, $query);
    $row = mysqli_fetch_assoc($result);
    
    $count = (int)($row['total_sales'] ?? 0);

    // 2. Add 5 (buffer) and then +1 (for the next ID)
    // Effectively: Count + 6
    $next_id = $count + 5 + 2;

    // 3. Ensure it stays within 4 digits (max 9999)
    if ($next_id > 9999) {
        $next_id = 9999; 
    }

    // 4. Format as 4 digits (e.g., 0007)
    $formatted_id = str_pad($next_id, 4, '0', STR_PAD_LEFT);

    echo json_encode(['next_id' => $formatted_id]);
    exit;
}

// --- IMPORT ACCOUNTS ---
if ($action == 'import_accounts') {
    $raw = file_get_contents("php://input");

    file_put_contents("debug.txt", $raw); // DEBUG

    $data = json_decode($raw, true);

    if (!is_array($data)) {
        echo json_encode([
            "status" => "error",
            "message" => "No data received"
        ]);
        exit;
    }

    $inserted = 0;
    $skipped = 0;

    foreach ($data as $row) {

        $account_type = mysqli_real_escape_string($conn, $row['account_type'] ?? 'accounts');
        $name   = mysqli_real_escape_string($conn, $row['name'] ?? '');
        $mobile = mysqli_real_escape_string($conn, $row['mobile'] ?? '');
        $email  = mysqli_real_escape_string($conn, $row['email'] ?? '');
        $dob    = mysqli_real_escape_string($conn, $row['date_of_birth'] ?? '');
        $gst    = mysqli_real_escape_string($conn, $row['gst_number'] ?? '');
        $address= mysqli_real_escape_string($conn, $row['address'] ?? '');

        if (empty($name) || empty($mobile)) {
            $skipped++;
            continue;
        }

        $sql = "INSERT INTO accounts 
                (account_type, name, mobile, email, date_of_birth, gst_number, address) 
                VALUES 
                ('$account_type', '$name', '$mobile', '$email', '$dob', '$gst', '$address')";

        if (mysqli_query($conn, $sql)) {
            $inserted++;
        } else {
            file_put_contents("error.txt", mysqli_error($conn));
        }
    }

    echo json_encode([
        "status" => "success",
        "inserted" => $inserted,
        "skipped" => $skipped
    ]);
    exit;
}
// --- IMPORT PRODUCTS ---
if ($action == 'import_products') {
    $data = json_decode(file_get_contents("php://input"), true);

    if (!is_array($data)) {
        echo json_encode(["status" => "error", "message" => "No data"]);
        exit;
    }

    $inserted = 0;

    foreach ($data as $row) {

        $product_type = mysqli_real_escape_string($conn, $row['product_type'] ?? 'Frame');
        $name         = mysqli_real_escape_string($conn, $row['name'] ?? '');
        $code         = mysqli_real_escape_string($conn, $row['product_code'] ?? '');
        $brand        = mysqli_real_escape_string($conn, $row['brand'] ?? '');
        $model        = mysqli_real_escape_string($conn, $row['model_name'] ?? '');
        $color        = mysqli_real_escape_string($conn, $row['color'] ?? '');
        $size         = mysqli_real_escape_string($conn, $row['size'] ?? '');
        $material     = mysqli_real_escape_string($conn, $row['material'] ?? '');
        $shape        = mysqli_real_escape_string($conn, $row['shape'] ?? '');
        $lens_type    = mysqli_real_escape_string($conn, $row['lens_type'] ?? '');
        $volume       = mysqli_real_escape_string($conn, $row['volume'] ?? '');
        $notes        = mysqli_real_escape_string($conn, $row['product_notes'] ?? '');

        if (empty($name) || empty($code)) continue;

        $sql = "INSERT INTO products 
        (product_type, name, product_code, brand, model_name, color, size, material, shape, lens_type, volume, product_notes)
        VALUES
        ('$product_type', '$name', '$code', '$brand', '$model', '$color', '$size', '$material', '$shape', '$lens_type', '$volume', '$notes')";

        if (mysqli_query($conn, $sql)) {
            $inserted++;
        } else {
            file_put_contents("product_error.txt", mysqli_error($conn));
        }
    }

    echo json_encode([
        "status" => "success",
        "inserted" => $inserted
    ]);
    exit;
}

// --- GET COMPANY DETAILS ---
if ($action == 'get_company') {
    $sql = "SELECT * FROM company_details ORDER BY id ASC LIMIT 1";
    $res = mysqli_query($conn, $sql);
    if ($res && mysqli_num_rows($res) > 0) {
        echo json_encode(mysqli_fetch_assoc($res));
    } else {
        echo json_encode([]); // No company yet
    }
    exit;
}

// --- SAVE COMPANY DETAILS (INSERT or UPDATE) ---
// --- SAVE COMPANY DETAILS (INSERT or UPDATE) ---
if ($action == 'save_company') {
    $data = json_decode(file_get_contents("php://input"), true);

    $id              = (int)($data['id'] ?? 0);
    $company_name    = mysqli_real_escape_string($conn, $data['company_name']    ?? '');
    $proprietor_name = mysqli_real_escape_string($conn, $data['proprietor_name'] ?? '');
    $mobile          = mysqli_real_escape_string($conn, $data['mobile']          ?? '');
    $email           = mysqli_real_escape_string($conn, $data['email']           ?? '');
    $gstin           = mysqli_real_escape_string($conn, $data['gstin']           ?? '');
    $gst_enabled     = isset($data['gst_enabled']) ? (int)$data['gst_enabled'] : 1;
    $city            = mysqli_real_escape_string($conn, $data['city']            ?? '');
    $address         = mysqli_real_escape_string($conn, $data['address']         ?? '');
    $photo_input     = $data['photo'] ?? '';

    // --- PHOTO HANDLING: Save base64 to file, store path ---
    $photo = $data['existing_photo'] ?? ''; // keep old path by default

    if (!empty($photo_input) && strpos($photo_input, 'data:image') === 0) {
        // It's a new base64 image — save to uploads folder
        $upload_dir = __DIR__ . '/uploads/company/';
        if (!is_dir($upload_dir)) {
            mkdir($upload_dir, 0755, true);
        }

        // Extract extension from base64 header
        preg_match('/data:image\/(\w+);base64,/', $photo_input, $matches);
        $ext = isset($matches[1]) ? $matches[1] : 'png';
        if ($ext === 'jpeg') $ext = 'jpg';

        $filename  = 'logo_' . time() . '.' . $ext;
        $filepath  = $upload_dir . $filename;
        $base64data = preg_replace('/^data:image\/\w+;base64,/', '', $photo_input);
        $decoded   = base64_decode($base64data);

        if ($decoded !== false && file_put_contents($filepath, $decoded)) {
            // Delete old file if exists
            if (!empty($photo) && file_exists(__DIR__ . '/' . $photo)) {
                unlink(__DIR__ . '/' . $photo);
            }
            $photo = 'uploads/company/' . $filename;
        }
    } elseif (!empty($photo_input) && strpos($photo_input, 'uploads/') === 0) {
        // Already a file path (no change)
        $photo = $photo_input;
    }

    $photo_escaped = mysqli_real_escape_string($conn, $photo);

    if ($id > 0) {
        $sql = "UPDATE company_details SET 
                    company_name    = '$company_name',
                    proprietor_name = '$proprietor_name',
                    mobile          = '$mobile',
                    email           = '$email',
                    gstin           = '$gstin',
                    gst_enabled     = $gst_enabled,
                    city            = '$city',
                    address         = '$address',
                    photo           = '$photo_escaped'
                WHERE id = $id";
    } else {
        $check = mysqli_query($conn, "SELECT id FROM company_details LIMIT 1");
        if ($check && mysqli_num_rows($check) > 0) {
            $existing    = mysqli_fetch_assoc($check);
            $existing_id = $existing['id'];
            $sql = "UPDATE company_details SET 
                        company_name    = '$company_name',
                        proprietor_name = '$proprietor_name',
                        mobile          = '$mobile',
                        email           = '$email',
                        gstin           = '$gstin',
                        gst_enabled     = $gst_enabled,
                        city            = '$city',
                        address         = '$address',
                        photo           = '$photo_escaped'
                    WHERE id = $existing_id";
        } else {
            $sql = "INSERT INTO company_details 
                        (company_name, proprietor_name, mobile, email, gstin, gst_enabled, city, address, photo)
                    VALUES 
                        ('$company_name', '$proprietor_name', '$mobile', '$email', '$gstin', $gst_enabled, '$city', '$address', '$photo_escaped')";
        }
    }

    if (mysqli_query($conn, $sql)) {
        echo json_encode([
            "status"  => "success",
            "message" => "Company details saved successfully",
            "photo"   => $photo  // return the saved file path to React
        ]);
    } else {
        echo json_encode(["status" => "error", "message" => mysqli_error($conn)]);
    }
    exit;
}
// --- DELETE COMPANY ---
if ($action == 'delete_company') {
    mysqli_query($conn, "DELETE FROM company_details");
    echo json_encode(["status" => "success", "message" => "Company details deleted"]);
    exit;
}

// --- DETAILED SALES REPORT (by date, product, customer, mobile, doctor) ---
if ($action == 'get_detailed_sales_report') {
    $from     = mysqli_real_escape_string($conn, $_GET['from']     ?? date('Y-m-d'));
    $to       = mysqli_real_escape_string($conn, $_GET['to']       ?? date('Y-m-d'));
    $customer = mysqli_real_escape_string($conn, $_GET['customer'] ?? '');
    $mobile   = mysqli_real_escape_string($conn, $_GET['mobile']   ?? '');
    $doctor   = mysqli_real_escape_string($conn, $_GET['doctor']   ?? '');
    $product  = mysqli_real_escape_string($conn, $_GET['product']  ?? '');

    // Core transaction segment layout filter [cite: 211]
    $where_base = "tl.master_data = 'sale'";

    // ── REVISED CONDITION FILTER ENGINE ────────────────────────────
    if (!empty($mobile)) {
        // If From and To dates match (default state), ignore date criteria completely
        if ($from === $to) {
            $where_filters = "tl.bill_number LIKE '%$mobile%'";
        } else {
            // If the user explicitly changed the dates to be different, filter by both mobile and date range
            $where_filters = "tl.bill_number LIKE '%$mobile%' AND tl.transaction_date BETWEEN '$from' AND '$to'";
        }
    } else {
        // Standard report filtering logic when mobile field is empty [cite: 231]
        $where_filters = "tl.transaction_date BETWEEN '$from' AND '$to'";
        
        if (!empty($customer)) {
            $where_filters .= " AND tl.account_name LIKE '%$customer%'";
        }
        if (!empty($doctor)) {
            $where_filters .= " AND (tl.refer_name LIKE '%$doctor%' OR tl.id IN (SELECT transaction_id FROM store_details WHERE master_data='sale' AND refer_name LIKE '%$doctor%'))";
        }
    }

    // Product search handling via store_details relational inner join sub-selection [cite: 211]
    $product_join = "";
    if (!empty($product)) {
        $product_join = "INNER JOIN store_details sd ON sd.transaction_id = tl.id 
                         AND sd.master_data = 'sale'
                         AND (sd.name LIKE '%$product%' OR sd.product_code LIKE '%$product%' OR sd.brand LIKE '%$product%')";
    }

    $sql = "
        SELECT
            tl.id,
            tl.id                                                                           AS transaction_id,
            tl.transaction_date,
            tl.delivery_date,
            tl.account_id,
            tl.account_name,
            tl.bill_number,
            tl.refer_name,
            tl.invoice_number,
            tl.age,
            tl.address,
            tl.date_of_birth,
            tl.total_amount,
            tl.total_amount                                                                 AS line_total,
            COALESCE(tl.cash, 0)                                                            AS cash,
            COALESCE(tl.online_cash, 0)                                                     AS online_cash,
            tl.online_payment_mode,
            COALESCE(tl.final_cash, 0)                                                      AS final_cash,
            COALESCE(tl.final_online_cash, 0)                                               AS final_online_cash,
            tl.final_online_payment_mode,
            tl.final_payment_date,
            (tl.total_amount
               - COALESCE(tl.cash,0)
               - COALESCE(tl.online_cash,0)
               - COALESCE(tl.final_cash,0)
               - COALESCE(tl.final_online_cash,0))                                          AS balance_due,
            -- Prescription Parameters mapping
            tl.re_sph,  tl.re_cyl,  tl.re_axis,  tl.re_add,
            tl.le_sph,  tl.le_cyl,  tl.le_axis,  tl.le_add,
            tl.dv_re_sph, tl.dv_re_cyl, tl.dv_re_axis, tl.dv_re_pd, tl.dv_re_va,
            tl.dv_le_sph, tl.dv_le_cyl, tl.dv_le_axis, tl.dv_le_pd, tl.dv_le_va,
            tl.nv_re_sph, tl.nv_re_cyl, tl.nv_re_axis, tl.nv_re_pd,
            tl.nv_le_sph, tl.nv_le_cyl, tl.nv_le_axis, tl.nv_le_pd,
            tl.add_re_sph, tl.add_le_sph,
            tl.lens_type_note,
            tl.pd_distance,
            tl.prescription_note,
            tl.total_taxable_value,
            tl.total_tax_value,
            -- Sub-query items configurations
            (SELECT COUNT(*) FROM store_details WHERE transaction_id = tl.id AND master_data = 'sale')       AS item_count,
            (SELECT SUM(ABS(quantity)) FROM store_details WHERE transaction_id = tl.id AND master_data = 'sale') AS total_qty,
            (SELECT GROUP_CONCAT(DISTINCT name SEPARATOR ', ') FROM store_details WHERE transaction_id = tl.id AND master_data = 'sale') AS product_names,
            (SELECT GROUP_CONCAT(DISTINCT product_type SEPARATOR ', ') FROM store_details WHERE transaction_id = tl.id AND master_data = 'sale') AS product_types,
            (SELECT GROUP_CONCAT(DISTINCT brand SEPARATOR ', ') FROM store_details WHERE transaction_id = tl.id AND master_data = 'sale') AS brands,
            (SELECT GROUP_CONCAT(DISTINCT refer_name SEPARATOR ', ') FROM store_details WHERE transaction_id = tl.id AND master_data = 'sale' AND refer_name != '' AND refer_name IS NOT NULL) AS sd_refer_names
        FROM transaction_list tl
        $product_join
        WHERE $where_base AND ($where_filters)
        GROUP BY tl.id
        ORDER BY tl.transaction_date DESC, tl.id DESC
    ";

    $res = mysqli_query($conn, $sql);
    if (!$res) {
        echo json_encode(["status" => "error", "message" => mysqli_error($conn)]);
        exit;
    }
    echo json_encode(mysqli_fetch_all($res, MYSQLI_ASSOC));
    exit;
}
if ($action == 'get_dob_report') {
    $from     = mysqli_real_escape_string($conn, $_GET['from']     ?? '');
    $to       = mysqli_real_escape_string($conn, $_GET['to']       ?? '');
    $name     = mysqli_real_escape_string($conn, $_GET['name']     ?? '');
    $mobile   = mysqli_real_escape_string($conn, $_GET['mobile']   ?? '');
    $month    = mysqli_real_escape_string($conn, $_GET['month']    ?? '');
    $acc_type = mysqli_real_escape_string($conn, $_GET['acc_type'] ?? '');

    $where = "date_of_birth IS NOT NULL AND date_of_birth != '' AND date_of_birth != '0000-00-00'";

    if (!empty($from))     $where .= " AND date_of_birth >= '$from'";
    if (!empty($to))       $where .= " AND date_of_birth <= '$to'";
    if (!empty($name))     $where .= " AND name LIKE '%$name%'";
    if (!empty($mobile))   $where .= " AND mobile LIKE '%$mobile%'";
    if (!empty($month))    $where .= " AND MONTH(date_of_birth) = $month";
    if (!empty($acc_type)) $where .= " AND account_type = '$acc_type'";

    $sql = "
        SELECT 
            id, account_type, name, mobile, email,
            date_of_birth, age, address, gst_number, created_at,
            TIMESTAMPDIFF(YEAR, date_of_birth, CURDATE()) AS calculated_age,
            DATE_FORMAT(date_of_birth, '%d %M') AS birthday_display,
            MONTH(date_of_birth) AS birth_month,
            DAY(date_of_birth)   AS birth_day,
            CASE 
                WHEN DATE_FORMAT(date_of_birth, '%m-%d') = DATE_FORMAT(CURDATE(), '%m-%d') 
                THEN 1 ELSE 0 
            END AS is_today,
            CASE 
                WHEN DATE_FORMAT(date_of_birth, '%m-%d') >= DATE_FORMAT(CURDATE(), '%m-%d')
                THEN DATEDIFF(
                    DATE_FORMAT(CONCAT(YEAR(CURDATE()), '-', MONTH(date_of_birth), '-', DAY(date_of_birth)), '%Y-%m-%d'),
                    CURDATE()
                )
                ELSE DATEDIFF(
                    DATE_FORMAT(CONCAT(YEAR(CURDATE())+1, '-', MONTH(date_of_birth), '-', DAY(date_of_birth)), '%Y-%m-%d'),
                    CURDATE()
                )
            END AS days_until_birthday
        FROM accounts
        WHERE $where
        ORDER BY MONTH(date_of_birth), DAY(date_of_birth)
    ";

    $res = mysqli_query($conn, $sql);
    if (!$res) {
        echo json_encode(["status" => "error", "message" => mysqli_error($conn)]);
        exit;
    }
    echo json_encode(mysqli_fetch_all($res, MYSQLI_ASSOC));
    exit;
}
// if ($action == 'get_dashboard') {
//     $today = date('Y-m-d');
//     $month_start = date('Y-m-01');
//     $month_end   = date('Y-m-t');

//     // ── Today's sales ──
//     $r = mysqli_fetch_assoc(mysqli_query($conn,
//         "SELECT COUNT(*) as cnt, COALESCE(SUM(total_amount),0) as total,
//                 COALESCE(SUM(cash),0) as cash,
//                 COALESCE(SUM(online_cash),0) as online
//          FROM transaction_list
//          WHERE master_data='sale' AND transaction_date='$today'"));
//     $today_sales = $r;

//     // ── This month's sales ──
//     $r = mysqli_fetch_assoc(mysqli_query($conn,
//         "SELECT COUNT(*) as cnt, COALESCE(SUM(total_amount),0) as total,
//                 COALESCE(SUM(cash),0) as cash,
//                 COALESCE(SUM(online_cash),0) as online
//          FROM transaction_list
//          WHERE master_data='sale'
//          AND transaction_date BETWEEN '$month_start' AND '$month_end'"));
//     $month_sales = $r;

//     // ── Total receivable (balance due = total - cash - online) ──
//     $r = mysqli_fetch_assoc(mysqli_query($conn,
//         "SELECT COALESCE(SUM(total_amount - cash - online_cash),0) as pending
//          FROM transaction_list
//          WHERE master_data='sale'
//          AND (total_amount - cash - online_cash) > 0"));
//     $total_pending = $r['pending'];

//     // ── Today pending deliveries ──
//     $r = mysqli_fetch_assoc(mysqli_query($conn,
//         "SELECT COUNT(*) as cnt FROM transaction_list
//          WHERE master_data='sale'
//          AND delivery_date >= '$today'
//          AND delivery_date IS NOT NULL AND delivery_date != ''"));
//     $pending_deliveries = $r['cnt'];

//     // ── Today deliveries due ──
//     $r = mysqli_fetch_assoc(mysqli_query($conn,
//         "SELECT COUNT(*) as cnt FROM transaction_list
//          WHERE master_data='sale' AND delivery_date='$today'"));
//     $today_deliveries = $r['cnt'];

//     // ── Total customers ──
//     $r = mysqli_fetch_assoc(mysqli_query($conn,
//         "SELECT COUNT(*) as cnt FROM accounts WHERE account_type='accounts'"));
//     $total_customers = $r['cnt'];

//     // ── New customers this month ──
//     $r = mysqli_fetch_assoc(mysqli_query($conn,
//         "SELECT COUNT(*) as cnt FROM accounts
//          WHERE account_type='accounts'
//          AND DATE(created_at) BETWEEN '$month_start' AND '$month_end'"));
//     $new_customers = $r['cnt'];

//     // ── Total purchase this month ──
//     $r = mysqli_fetch_assoc(mysqli_query($conn,
//         "SELECT COALESCE(SUM(total_amount),0) as total, COUNT(*) as cnt
//          FROM transaction_list
//          WHERE master_data='purchase'
//          AND transaction_date BETWEEN '$month_start' AND '$month_end'"));
//     $month_purchase = $r;

//     // ── Birthdays today ──
//     $r = mysqli_fetch_assoc(mysqli_query($conn,
//         "SELECT COUNT(*) as cnt FROM accounts
//          WHERE DATE_FORMAT(date_of_birth,'%m-%d') = DATE_FORMAT(CURDATE(),'%m-%d')
//          AND date_of_birth != '0000-00-00' AND date_of_birth != ''"));
//     $bday_today = $r['cnt'];

//     // ── Recent 5 sales ──
//     $res = mysqli_query($conn,
//         "SELECT id, account_name, bill_number, total_amount, cash, online_cash,
//                 online_payment_mode, transaction_date, delivery_date, invoice_number
//          FROM transaction_list
//          WHERE master_data='sale'
//          ORDER BY id DESC LIMIT 5");
//     $recent_sales = mysqli_fetch_all($res, MYSQLI_ASSOC);

//     // ── Pending deliveries list (next 7 days) ──
//     $res = mysqli_query($conn,
//         "SELECT id, account_name, bill_number, total_amount,
//                 delivery_date, invoice_number
//          FROM transaction_list
//          WHERE master_data='sale'
//          AND delivery_date BETWEEN '$today' AND DATE_ADD('$today', INTERVAL 7 DAY)
//          AND delivery_date IS NOT NULL AND delivery_date != ''
//          ORDER BY delivery_date ASC LIMIT 10");
//     $delivery_list = mysqli_fetch_all($res, MYSQLI_ASSOC);

//     // ── Doctor-wise referral this month ──
//     $res = mysqli_query($conn,
//         "SELECT refer_name,
//                 COUNT(*) as cnt,
//                 COALESCE(SUM(total_amount),0) as total
//          FROM transaction_list
//          WHERE master_data='sale'
//          AND refer_name != '' AND refer_name IS NOT NULL
//          AND transaction_date BETWEEN '$month_start' AND '$month_end'
//          GROUP BY refer_name
//          ORDER BY cnt DESC LIMIT 5");
//     $doctor_refs = mysqli_fetch_all($res, MYSQLI_ASSOC);

//     echo json_encode([
//         "today_sales"        => $today_sales,
//         "month_sales"        => $month_sales,
//         "total_pending"      => $total_pending,
//         "pending_deliveries" => $pending_deliveries,
//         "today_deliveries"   => $today_deliveries,
//         "total_customers"    => $total_customers,
//         "new_customers"      => $new_customers,
//         "month_purchase"     => $month_purchase,
//         "bday_today"         => $bday_today,
//         "recent_sales"       => $recent_sales,
//         "delivery_list"      => $delivery_list,
//         "doctor_refs"        => $doctor_refs,
//     ]);
//     exit;
// }
if ($action == 'get_dashboard') {
    $today       = date('Y-m-d');
    $month_start = date('Y-m-01');
    $month_end   = date('Y-m-t');
 
    // ── TOTAL ALL-TIME SALES ─────────────────────────────────────
    $r = mysqli_fetch_assoc(mysqli_query($conn,
        "SELECT COUNT(*) as cnt,
                COALESCE(SUM(total_amount),0)  as total,
                COALESCE(SUM(cash),0)          as cash,
                COALESCE(SUM(online_cash),0)   as online
         FROM transaction_list
         WHERE master_data='sale'"));
    $total_sales = $r;
 
    // ── TOTAL RECEIVABLE all-time (cash + online only, no final) ─
    //    kept for backward compat; dashboard currently uses month_sales
    $r = mysqli_fetch_assoc(mysqli_query($conn,
        "SELECT
                COALESCE(SUM(cash),0)                                             as total_cash,
                COALESCE(SUM(online_cash),0)                                      as total_online,
                COALESCE(SUM(COALESCE(cash,0) + COALESCE(online_cash,0)
                             + COALESCE(final_cash,0)
                             + COALESCE(final_online_cash,0)),0)                  as total_received
         FROM transaction_list
         WHERE master_data='sale'"));
    $total_receivable = $r;
 
    // ── TOTAL PENDING all-time (deducts final payments) ──────────
    $r = mysqli_fetch_assoc(mysqli_query($conn,
        "SELECT
                COALESCE(SUM(
                    total_amount
                    - COALESCE(cash,0)
                    - COALESCE(online_cash,0)
                    - COALESCE(final_cash,0)
                    - COALESCE(final_online_cash,0)
                ),0)          as pending,
                COUNT(*)      as pending_count
         FROM transaction_list
         WHERE master_data='sale'
           AND (
               total_amount
               - COALESCE(cash,0)
               - COALESCE(online_cash,0)
               - COALESCE(final_cash,0)
               - COALESCE(final_online_cash,0)
           ) > 0"));
    $total_pending = $r;
 
    // ── TODAY'S SALES ─────────────────────────────────────────────
    $r = mysqli_fetch_assoc(mysqli_query($conn,
        "SELECT COUNT(*) as cnt,
                COALESCE(SUM(total_amount),0) as total,
                COALESCE(SUM(cash),0)         as cash,
                COALESCE(SUM(online_cash),0)  as online
         FROM transaction_list
         WHERE master_data='sale'
           AND transaction_date='$today'"));
    $today_sales = $r;
 
    // ── THIS MONTH'S SALES (includes final_cash / final_online) ──
    $r = mysqli_fetch_assoc(mysqli_query($conn,
        "SELECT
                COUNT(*)                                          as cnt,
                COALESCE(SUM(total_amount),0)                     as total,
                COALESCE(SUM(cash),0)                             as cash,
                COALESCE(SUM(online_cash),0)                      as online,
                COALESCE(SUM(COALESCE(final_cash,0)),0)           as final_cash,
                COALESCE(SUM(COALESCE(final_online_cash,0)),0)    as final_online
         FROM transaction_list
         WHERE master_data='sale'
           AND transaction_date BETWEEN '$month_start' AND '$month_end'"));
    $month_sales = $r;
 
    // ── PENDING DELIVERIES (upcoming) ────────────────────────────
    $r = mysqli_fetch_assoc(mysqli_query($conn,
        "SELECT COUNT(*) as cnt
         FROM transaction_list
         WHERE master_data='sale'
           AND delivery_date >= '$today'
           AND delivery_date IS NOT NULL
           AND delivery_date != ''"));
    $pending_deliveries = $r['cnt'];
 
    // ── TODAY'S DELIVERIES DUE ────────────────────────────────────
    $r = mysqli_fetch_assoc(mysqli_query($conn,
        "SELECT COUNT(*) as cnt
         FROM transaction_list
         WHERE master_data='sale'
           AND delivery_date='$today'"));
    $today_deliveries = $r['cnt'];
 
    // ── TOTAL CUSTOMERS ───────────────────────────────────────────
    $r = mysqli_fetch_assoc(mysqli_query($conn,
        "SELECT COUNT(*) as cnt
         FROM accounts
         WHERE account_type='accounts'"));
    $total_customers = $r['cnt'];
 
    // ── NEW CUSTOMERS THIS MONTH ──────────────────────────────────
    $r = mysqli_fetch_assoc(mysqli_query($conn,
        "SELECT COUNT(*) as cnt
         FROM accounts
         WHERE account_type='accounts'
           AND DATE(created_at) BETWEEN '$month_start' AND '$month_end'"));
    $new_customers = $r['cnt'];
 
    // ── MONTH PURCHASE ────────────────────────────────────────────
    $r = mysqli_fetch_assoc(mysqli_query($conn,
        "SELECT COALESCE(SUM(total_amount),0) as total,
                COUNT(*)                      as cnt
         FROM transaction_list
         WHERE master_data='purchase'
           AND transaction_date BETWEEN '$month_start' AND '$month_end'"));
    $month_purchase = $r;
 
    // ── BIRTHDAYS TODAY ───────────────────────────────────────────
    $r = mysqli_fetch_assoc(mysqli_query($conn,
        "SELECT COUNT(*) as cnt
         FROM accounts
         WHERE DATE_FORMAT(date_of_birth,'%m-%d') = DATE_FORMAT(CURDATE(),'%m-%d')
           AND date_of_birth != '0000-00-00'
           AND date_of_birth != ''"));
    $bday_today = $r['cnt'];
 
    // ── RECENT 5 SALES (includes final_cash columns) ─────────────
    $res = mysqli_query($conn,
        "SELECT id, account_name, bill_number, total_amount,
                cash, online_cash, online_payment_mode,
                transaction_date, delivery_date, invoice_number,
                COALESCE(final_cash,0)         as final_cash,
                COALESCE(final_online_cash,0)  as final_online_cash
         FROM transaction_list
         WHERE master_data='sale'
         ORDER BY id DESC LIMIT 5");
    $recent_sales = mysqli_fetch_all($res, MYSQLI_ASSOC);
 
    // ── UPCOMING DELIVERIES (next 7 days) ─────────────────────────
    $res = mysqli_query($conn,
        "SELECT id, account_name, bill_number, total_amount,
                delivery_date, invoice_number
         FROM transaction_list
         WHERE master_data='sale'
           AND delivery_date BETWEEN '$today' AND DATE_ADD('$today', INTERVAL 7 DAY)
           AND delivery_date IS NOT NULL
           AND delivery_date != ''
         ORDER BY delivery_date ASC LIMIT 10");
    $delivery_list = mysqli_fetch_all($res, MYSQLI_ASSOC);
 
    // ── TOP DOCTOR REFERRALS THIS MONTH ──────────────────────────
    $res = mysqli_query($conn,
        "SELECT refer_name,
                COUNT(*)                      as cnt,
                COALESCE(SUM(total_amount),0) as total
         FROM transaction_list
         WHERE master_data='sale'
           AND refer_name != ''
           AND refer_name IS NOT NULL
           AND transaction_date BETWEEN '$month_start' AND '$month_end'
         GROUP BY refer_name
         ORDER BY cnt DESC LIMIT 5");
    $doctor_refs = mysqli_fetch_all($res, MYSQLI_ASSOC);
 
    echo json_encode([
        "total_sales"        => $total_sales,
        "total_receivable"   => $total_receivable,
        "total_pending"      => $total_pending,
        "today_sales"        => $today_sales,
        "month_sales"        => $month_sales,
        "pending_deliveries" => $pending_deliveries,
        "today_deliveries"   => $today_deliveries,
        "total_customers"    => $total_customers,
        "new_customers"      => $new_customers,
        "month_purchase"     => $month_purchase,
        "bday_today"         => $bday_today,
        "recent_sales"       => $recent_sales,
        "delivery_list"      => $delivery_list,
        "doctor_refs"        => $doctor_refs,
    ]);
    exit;
}
// --- PENDING ORDERS & PAYMENTS REPORT ---
// if ($action == 'get_pending_report') {
//     $from     = mysqli_real_escape_string($conn, $_GET['from']     ?? '');
//     $to       = mysqli_real_escape_string($conn, $_GET['to']       ?? '');
//     $customer = mysqli_real_escape_string($conn, $_GET['customer'] ?? '');
//     $type     = mysqli_real_escape_string($conn, $_GET['type']     ?? 'all');
//     // type = 'all' | 'pending_payment' | 'pending_delivery'

//     $where = "master_data = 'sale'";

//     if (!empty($from) && !empty($to))
//         $where .= " AND transaction_date BETWEEN '$from' AND '$to'";

//     if (!empty($customer))
//         $where .= " AND (account_name LIKE '%$customer%' OR bill_number LIKE '%$customer%')";

//     if ($type === 'pending_payment')
//         $where .= " AND (total_amount - COALESCE(cash,0) - COALESCE(online_cash,0)) > 0";

//     if ($type === 'pending_delivery')
//         $where .= " AND delivery_date >= CURDATE() AND delivery_date IS NOT NULL AND delivery_date != '' AND delivery_date != '0000-00-00'";

//     if ($type === 'all')
//         $where .= " AND (
//             (total_amount - COALESCE(cash,0) - COALESCE(online_cash,0)) > 0
//             OR (delivery_date >= CURDATE() AND delivery_date IS NOT NULL AND delivery_date != '' AND delivery_date != '0000-00-00')
//         )";

//     $sql = "
//         SELECT
//             id,
//             invoice_number,
//             account_name,
//             bill_number,
//             address,
//             transaction_date,
//             delivery_date,
//             total_amount,
//             COALESCE(cash, 0)        AS cash,
//             COALESCE(online_cash, 0) AS online_cash,
//             online_payment_mode,
//             (total_amount - COALESCE(cash,0) - COALESCE(online_cash,0)) AS balance_due,
//             CASE
//                 WHEN delivery_date IS NULL OR delivery_date = '' OR delivery_date = '0000-00-00' THEN 'No Delivery Date'
//                 WHEN delivery_date < CURDATE() THEN 'Overdue'
//                 WHEN delivery_date = CURDATE() THEN 'Today'
//                 ELSE CONCAT('In ', DATEDIFF(delivery_date, CURDATE()), ' day(s)')
//             END AS delivery_status,
//             DATEDIFF(CURDATE(), transaction_date) AS days_since_sale
//         FROM transaction_list
//         WHERE $where
//         ORDER BY
//             CASE WHEN delivery_date = CURDATE() THEN 0
//                  WHEN delivery_date < CURDATE() THEN 1
//                  ELSE 2 END,
//             delivery_date ASC,
//             (total_amount - COALESCE(cash,0) - COALESCE(online_cash,0)) DESC
//     ";

//     $res = mysqli_query($conn, $sql);
//     if (!$res) {
//         echo json_encode(["status" => "error", "message" => mysqli_error($conn)]);
//         exit;
//     }
//     echo json_encode(mysqli_fetch_all($res, MYSQLI_ASSOC));
//     exit;
// }
// --- PENDING ORDERS & PAYMENTS REPORT ---
if ($action == 'get_pending_report') {
    $from     = mysqli_real_escape_string($conn, $_GET['from']     ?? '');
    $to       = mysqli_real_escape_string($conn, $_GET['to']       ?? '');
    $customer = mysqli_real_escape_string($conn, $_GET['customer'] ?? '');
    $type     = mysqli_real_escape_string($conn, $_GET['type']     ?? 'all');

    $where = "master_data = 'sale'";

    if (!empty($from) && !empty($to)) {
        $where .= " AND transaction_date BETWEEN '$from' AND '$to'";
    }

    if (!empty($customer)) {
        $where .= " AND (account_name LIKE '%$customer%' OR bill_number LIKE '%$customer%')";
    }

    // Balance due calculation (accounting for final payments)
    $balance_expr = "(total_amount 
                      - COALESCE(cash,0) 
                      - COALESCE(online_cash,0) 
                      - COALESCE(final_cash,0) 
                      - COALESCE(final_online_cash,0))";

    if ($type === 'pending_payment') {
        $where .= " AND $balance_expr > 0";
    }

    if ($type === 'pending_delivery') {
        $where .= " AND delivery_date >= CURDATE() AND delivery_date IS NOT NULL AND delivery_date != '' AND delivery_date != '0000-00-00'";
    }

    if ($type === 'all') {
        $where .= " AND (
            $balance_expr > 0
            OR (delivery_date >= CURDATE() AND delivery_date IS NOT NULL AND delivery_date != '' AND delivery_date != '0000-00-00')
        )";
    }

    $sql = "
        SELECT
            id,
            invoice_number,
            account_name,
            bill_number,
            address,
            transaction_date,
            delivery_date,
            total_amount,
            COALESCE(cash, 0)              AS cash,
            COALESCE(online_cash, 0)        AS online_cash,
            online_payment_mode,
            COALESCE(final_cash, 0)        AS final_cash,
            COALESCE(final_online_cash, 0) AS final_online_cash,
            final_online_payment_mode,
            final_payment_date,
            $balance_expr                  AS balance_due,
            CASE
                WHEN delivery_date IS NULL OR delivery_date = '' OR delivery_date = '0000-00-00' THEN 'No Delivery Date'
                WHEN delivery_date < CURDATE() THEN 'Overdue'
                WHEN delivery_date = CURDATE() THEN 'Today'
                ELSE CONCAT('In ', DATEDIFF(delivery_date, CURDATE()), ' day(s)')
            END AS delivery_status,
            DATEDIFF(CURDATE(), transaction_date) AS days_since_sale
        FROM transaction_list
        WHERE $where
        ORDER BY transaction_date DESC, invoice_number DESC, id DESC
    ";

    $res = mysqli_query($conn, $sql);
    if (!$res) {
        echo json_encode(["status" => "error", "message" => mysqli_error($conn)]);
        exit;
    }
    echo json_encode(mysqli_fetch_all($res, MYSQLI_ASSOC));
    exit;
}
// --- BULK DELETE TRANSACTIONS ---
// if ($action == 'bulk_delete_transactions') {
//     $data = json_decode(file_get_contents("php://input"), true);
//     $ids  = $data['ids'] ?? [];

//     if (empty($ids) || !is_array($ids)) {
//         echo json_encode(["status" => "error", "message" => "No IDs provided"]);
//         exit;
//     }

//     $safe_ids = array_map('intval', $ids);
//     $id_list  = implode(',', $safe_ids);

//     mysqli_begin_transaction($conn);
//     try {
//         // Only delete store_details rows linked to purchase transactions
//         if (!mysqli_query($conn, "DELETE FROM store_details 
//                                   WHERE transaction_id IN ($id_list) 
//                                   AND master_data = 'purchase'"))
//             throw new Exception("store_details delete failed: " . mysqli_error($conn));

//         // Only delete purchase headers
//         if (!mysqli_query($conn, "DELETE FROM transaction_list 
//                                   WHERE id IN ($id_list) 
//                                   AND master_data = 'purchase'"))
//             throw new Exception("transaction_list delete failed: " . mysqli_error($conn));

//         mysqli_commit($conn);
//         echo json_encode([
//             "status"  => "success",
//             "message" => count($safe_ids) . " purchase record(s) deleted successfully",
//             "deleted" => count($safe_ids)
//         ]);
//     } catch (Exception $e) {
//         mysqli_rollback($conn);
//         echo json_encode(["status" => "error", "message" => $e->getMessage()]);
//     }
//     exit;
// }
// --- BULK DELETE TRANSACTIONS (PURCHASE ONLY) ---
if ($action == 'bulk_delete_transactions') {
    $data = json_decode(file_get_contents("php://input"), true);
    $ids  = $data['ids'] ?? [];

    if (empty($ids) || !is_array($ids)) {
        echo json_encode(["status" => "error", "message" => "No IDs provided"]);
        exit;
    }

    $safe_ids = array_map('intval', $ids);
    $id_list  = implode(',', $safe_ids);

    mysqli_begin_transaction($conn);
    try {
        // Reverse stock before deleting
        $items_res = mysqli_query($conn,
            "SELECT product_id, quantity FROM store_details
             WHERE transaction_id IN ($id_list) AND master_data = 'purchase'");
        while ($row = mysqli_fetch_assoc($items_res)) {
            $pid = (int)$row['product_id'];
            $qty = (int)$row['quantity'];
            if ($pid > 0) {
                mysqli_query($conn,
                    "UPDATE products SET stock_quantity = stock_quantity - $qty WHERE id = $pid");
            }
        }

        if (!mysqli_query($conn,
            "DELETE FROM store_details WHERE transaction_id IN ($id_list) AND master_data = 'purchase'"))
            throw new Exception("store_details delete failed: " . mysqli_error($conn));

        if (!mysqli_query($conn,
            "DELETE FROM transaction_list WHERE id IN ($id_list) AND master_data = 'purchase'"))
            throw new Exception("transaction_list delete failed: " . mysqli_error($conn));

        mysqli_commit($conn);
        echo json_encode([
            "status"  => "success",
            "message" => count($safe_ids) . " purchase record(s) deleted successfully",
            "deleted" => count($safe_ids)
        ]);
    } catch (Exception $e) {
        mysqli_rollback($conn);
        echo json_encode(["status" => "error", "message" => $e->getMessage()]);
    }
    exit;
}

// if ($action == 'get_detailed_purchase_report') {
//     $from     = mysqli_real_escape_string($conn, $_GET['from']     ?? date('Y-m-d'));
//     $to       = mysqli_real_escape_string($conn, $_GET['to']       ?? date('Y-m-d'));
//     $supplier = mysqli_real_escape_string($conn, $_GET['supplier'] ?? '');
//     $bill     = mysqli_real_escape_string($conn, $_GET['bill']     ?? '');
//     $product  = mysqli_real_escape_string($conn, $_GET['product']  ?? '');
//     $brand    = mysqli_real_escape_string($conn, $_GET['brand']    ?? '');

//     $where = "sd.master_data = 'purchase' AND sd.transaction_date BETWEEN '$from' AND '$to'";

//     if (!empty($supplier)) $where .= " AND sd.account_name LIKE '%$supplier%'";
//     if (!empty($bill))     $where .= " AND tl.bill_number  LIKE '%$bill%'";
//     if (!empty($product))  $where .= " AND (sd.name LIKE '%$product%' OR sd.product_code LIKE '%$product%')";
//     if (!empty($brand))    $where .= " AND sd.brand LIKE '%$brand%'";

//     $sql = "
//         SELECT
//             sd.id,
//             sd.transaction_id,
//             sd.transaction_date,
//             sd.account_id,
//             sd.account_name,
//             tl.bill_number,
//             tl.gst_number,
//             tl.address,
//             sd.product_type,
//             sd.product_code,
//             sd.name           AS product_name,
//             sd.brand,
//             sd.color,
//             sd.size,
//             sd.gender,
//             sd.material,
//             sd.shape,
//             sd.lens_type,
//             sd.refractive_index,
//             sd.barcode,
//             sd.quantity,
//             sd.purchase_price,
//             sd.sale_price,
//             (sd.purchase_price * ABS(sd.quantity)) AS line_total,
//             tl.total_amount
//         FROM store_details sd
//         LEFT JOIN transaction_list tl ON tl.id = sd.transaction_id
//         WHERE $where
//         ORDER BY sd.transaction_date DESC, sd.transaction_id DESC
//     ";

//     $res = mysqli_query($conn, $sql);
//     if (!$res) {
//         echo json_encode(["status" => "error", "message" => mysqli_error($conn)]);
//         exit;
//     }
//     echo json_encode(mysqli_fetch_all($res, MYSQLI_ASSOC));
//     exit;
// }
 if ($action == 'get_detailed_purchase_report') {
    $from     = mysqli_real_escape_string($conn, $_GET['from']     ?? date('Y-m-d'));
    $to       = mysqli_real_escape_string($conn, $_GET['to']       ?? date('Y-m-d'));
    $supplier = mysqli_real_escape_string($conn, $_GET['supplier'] ?? '');
    $bill     = mysqli_real_escape_string($conn, $_GET['bill']     ?? '');
    $product  = mysqli_real_escape_string($conn, $_GET['product']  ?? '');
    $brand    = mysqli_real_escape_string($conn, $_GET['brand']    ?? '');

    $where = "tl.master_data = 'purchase' AND tl.transaction_date BETWEEN '$from' AND '$to'";

    if (!empty($supplier)) $where .= " AND tl.account_name LIKE '%$supplier%'";
    if (!empty($bill))     $where .= " AND tl.bill_number  LIKE '%$bill%'";
    if (!empty($product))  $where .= " AND (sd.name LIKE '%$product%' OR sd.product_code LIKE '%$product%')";
    if (!empty($brand))    $where .= " AND sd.brand LIKE '%$brand%'";

    $sql = "
        SELECT
            tl.id                          AS transaction_id,
            tl.transaction_date,
            tl.account_id,
            tl.account_name,
            tl.bill_number,
            tl.purchase_bill_number,
            tl.gst_number,
            tl.address,
            tl.total_amount,
            tl.total_taxable_value,
            tl.total_tax_value,

            -- Aggregated item info
            COUNT(sd.id)                                        AS total_items,
            SUM(ABS(sd.quantity))                               AS total_qty,
            SUM(sd.purchase_price * ABS(sd.quantity))          AS total_purchase,
            SUM(sd.sale_price     * ABS(sd.quantity))          AS total_mrp,

            -- Product types in this bill (comma joined)
            GROUP_CONCAT(DISTINCT sd.product_type ORDER BY sd.product_type SEPARATOR ', ') AS product_types,
            GROUP_CONCAT(DISTINCT sd.brand        ORDER BY sd.brand        SEPARATOR ', ') AS brands,
            GROUP_CONCAT(DISTINCT sd.name         ORDER BY sd.name         SEPARATOR ', ') AS product_names

        FROM transaction_list tl
        LEFT JOIN store_details sd 
            ON sd.transaction_id = tl.id 
            AND sd.master_data = 'purchase'
        WHERE $where
        GROUP BY
            tl.id, tl.transaction_date, tl.account_id, tl.account_name,
            tl.bill_number, tl.gst_number, tl.address, tl.total_amount
        ORDER BY tl.transaction_date DESC, tl.id DESC
    ";

    $res = mysqli_query($conn, $sql);
    if (!$res) {
        echo json_encode(["status" => "error", "message" => mysqli_error($conn)]);
        exit;
    }
    echo json_encode(mysqli_fetch_all($res, MYSQLI_ASSOC));
    exit;
}
if ($action == 'get_customer_info_report') {
    $name   = mysqli_real_escape_string($conn, $_GET['name']   ?? '');
    $mobile = mysqli_real_escape_string($conn, $_GET['mobile'] ?? '');
 
    if (empty($name) && empty($mobile)) {
        echo json_encode(["status" => "error", "message" => "Please provide name or mobile to search"]);
        exit;
    }
 
    // ── 1. Account master info ──
    $acc_where = "1=1";
    if (!empty($name))   $acc_where .= " AND name LIKE '%$name%'";
    if (!empty($mobile)) $acc_where .= " AND mobile LIKE '%$mobile%'";
 
    $acc_res = mysqli_query($conn,
        "SELECT * FROM accounts WHERE $acc_where ORDER BY id DESC LIMIT 20");
    $accounts = mysqli_fetch_all($acc_res, MYSQLI_ASSOC);
 
    if (empty($accounts)) {
        echo json_encode(["status" => "not_found", "message" => "No customer found"]);
        exit;
    }
 
    // Collect account IDs and mobiles for joining
    $acc_ids     = array_column($accounts, 'id');
    $acc_mobiles = array_map(fn($a) => "'" . mysqli_real_escape_string($conn, $a['mobile']) . "'", $accounts);
    $acc_names   = array_map(fn($a) => "'" . mysqli_real_escape_string($conn, $a['name'])   . "'", $accounts);
 
    $id_list     = implode(',', array_map('intval', $acc_ids));
    $mobile_list = implode(',', $acc_mobiles);
    $name_list   = implode(',', $acc_names);
 
    // ── 2. All sale transactions ──
    $sales_res = mysqli_query($conn,
        "SELECT id, invoice_number, transaction_date, delivery_date,
                account_name, bill_number, total_amount,
                COALESCE(cash,0) AS cash,
                COALESCE(online_cash,0) AS online_cash,
                online_payment_mode,
                COALESCE(final_cash, 0) AS final_cash,
                COALESCE(final_online_cash, 0) AS final_online_cash,
                final_online_payment_mode,
                final_payment_date,
                (total_amount - COALESCE(cash,0) - COALESCE(online_cash,0) - COALESCE(final_cash,0) - COALESCE(final_online_cash,0)) AS balance_due,
                refer_name, address, age, date_of_birth
         FROM transaction_list
         WHERE master_data = 'sale'
           AND (account_id IN ($id_list) OR bill_number IN ($mobile_list) OR account_name IN ($name_list))
         ORDER BY transaction_date DESC");
    $sales = mysqli_fetch_all($sales_res, MYSQLI_ASSOC);
 
    // ── 3. All sale items (store_details) ──
    $items_res = mysqli_query($conn,
        "SELECT sd.*, tl.invoice_number
         FROM store_details sd
         LEFT JOIN transaction_list tl ON tl.id = sd.transaction_id
         WHERE sd.master_data = 'sale'
           AND (sd.account_id IN ($id_list) OR sd.account_name IN ($name_list))
         ORDER BY sd.transaction_date DESC");
    $items = mysqli_fetch_all($items_res, MYSQLI_ASSOC);
 
    // ── 4. Summary stats ──
    $total_sale          = array_sum(array_column($sales, 'total_amount'));
    $total_cash          = array_sum(array_column($sales, 'cash'));
    $total_online        = array_sum(array_column($sales, 'online_cash'));
    $total_final_cash    = array_sum(array_column($sales, 'final_cash'));
    $total_final_online  = array_sum(array_column($sales, 'final_online_cash'));
    $total_balance       = array_sum(array_column($sales, 'balance_due'));
 
    echo json_encode([
        "status"        => "success",
        "accounts"      => $accounts,
        "sales"         => $sales,
        "items"         => $items,
        "summary"       => [
            "total_transactions"   => count($sales),
            "total_items"          => count($items),
            "total_sale"           => round($total_sale, 2),
            "total_cash"           => round($total_cash + $total_final_cash, 2),
            "total_online"         => round($total_online + $total_final_online, 2),
            "total_collected"      => round($total_cash + $total_final_cash + $total_online + $total_final_online, 2),
            "total_balance_due"    => round($total_balance, 2),
        ]
    ]);
    exit;
}
if ($action == 'save_final_payment') {
    $data = json_decode(file_get_contents("php://input"), true);
    
    $transaction_id   = (int)($data['transaction_id'] ?? 0);
    $final_date       = mysqli_real_escape_string($conn, $data['final_payment_date'] ?? date('Y-m-d'));
    $payments         = $data['payments'] ?? [];

    if ($transaction_id <= 0) {
        echo json_encode(["status" => "error", "message" => "Invalid transaction ID"]);
        exit;
    }

    // Map payments same way as add_sale
    $final_cash        = 0.00;
    $final_online      = 0.00;
    $final_online_mode = [];

    foreach ($payments as $pmt) {
        $amt = (float)($pmt['amount'] ?? 0);
        if ($amt <= 0) continue;
        $is_cash = (
            (isset($pmt['mode_id'])   && (int)$pmt['mode_id']   === 1) ||
            (isset($pmt['mode_name']) && strtolower(trim($pmt['mode_name'])) === 'cash')
        );
        if ($is_cash) {
            $final_cash += $amt;
        } else {
            $final_online += $amt;
            $mode = mysqli_real_escape_string($conn, $pmt['mode_name'] ?? '');
            if ($mode) $final_online_mode[] = $mode;
        }
    }

    $final_cash        = round($final_cash, 2);
    $final_online      = round($final_online, 2);
    $final_mode_str    = mysqli_real_escape_string($conn, implode(', ', $final_online_mode));

    mysqli_begin_transaction($conn);
    try {
        // Update transaction_list
        $sql = "UPDATE transaction_list SET
                    final_payment_date        = '$final_date',
                    final_cash                = $final_cash,
                    final_online_cash         = $final_online,
                    final_online_payment_mode = '$final_mode_str'
                WHERE id = $transaction_id AND master_data = 'sale'";

        if (!mysqli_query($conn, $sql))
            throw new Exception("transaction_list update failed: " . mysqli_error($conn));

        // Update store_details rows for the same transaction
        $sql2 = "UPDATE store_details SET
                    final_payment_date        = '$final_date',
                    final_cash                = $final_cash,
                    final_online_cash         = $final_online,
                    final_online_payment_mode = '$final_mode_str'
                WHERE transaction_id = $transaction_id AND master_data = 'sale'";

        if (!mysqli_query($conn, $sql2))
            throw new Exception("store_details update failed: " . mysqli_error($conn));

        mysqli_commit($conn);
        echo json_encode([
            "status"  => "success",
            "message" => "Final payment saved. Cash: ₹$final_cash | Online ($final_mode_str): ₹$final_online"
        ]);
    } catch (Exception $e) {
        mysqli_rollback($conn);
        echo json_encode(["status" => "error", "message" => $e->getMessage()]);
    }
    exit;
}
if ($action == 'get_activity_report') {
    $from = mysqli_real_escape_string($conn, $_GET['from'] ?? date('Y-m-d'));
    $to   = mysqli_real_escape_string($conn, $_GET['to']   ?? date('Y-m-d'));

    $sales_res = mysqli_query($conn,
        "SELECT id, invoice_number, account_name, bill_number,
                transaction_date, delivery_date, total_amount,
                COALESCE(cash, 0)                AS cash,
                COALESCE(online_cash, 0)         AS online_cash,
                online_payment_mode,
                COALESCE(final_cash, 0)          AS final_cash,
                COALESCE(final_online_cash, 0)   AS final_online_cash,
                final_online_payment_mode,
                final_payment_date,
                (total_amount
                 - COALESCE(cash, 0)
                 - COALESCE(online_cash, 0)
                 - COALESCE(final_cash, 0)
                 - COALESCE(final_online_cash, 0)) AS balance_due
         FROM transaction_list
         WHERE master_data = 'sale'
           AND transaction_date BETWEEN '$from' AND '$to'
         ORDER BY id DESC");
    $today_sales = mysqli_fetch_all($sales_res, MYSQLI_ASSOC);

    $cleared_res = mysqli_query($conn,
        "SELECT id, invoice_number, account_name, bill_number,
                transaction_date, total_amount,
                COALESCE(cash, 0)                AS cash,
                COALESCE(online_cash, 0)         AS online_cash,
                online_payment_mode,
                COALESCE(final_cash, 0)          AS final_cash,
                COALESCE(final_online_cash, 0)   AS final_online_cash,
                final_online_payment_mode,
                final_payment_date,
                (total_amount
                 - COALESCE(cash, 0)
                 - COALESCE(online_cash, 0)
                 - COALESCE(final_cash, 0)
                 - COALESCE(final_online_cash, 0)) AS balance_due
         FROM transaction_list
         WHERE master_data = 'sale'
           AND final_payment_date BETWEEN '$from' AND '$to'
           AND (COALESCE(final_cash, 0) + COALESCE(final_online_cash, 0)) > 0
           AND transaction_date NOT BETWEEN '$from' AND '$to'
         ORDER BY id DESC");
    $cleared_dues = mysqli_fetch_all($cleared_res, MYSQLI_ASSOC);

    $total_today_sale          = array_sum(array_column($today_sales,  'total_amount'));
    $total_today_cash          = array_sum(array_column($today_sales,  'cash'));
    $total_today_online        = array_sum(array_column($today_sales,  'online_cash'));
    $total_today_final_cash    = array_sum(array_column($today_sales,  'final_cash'));
    $total_today_final_online  = array_sum(array_column($today_sales,  'final_online_cash'));
    $total_cleared_cash        = array_sum(array_column($cleared_dues, 'final_cash'));
    $total_cleared_online      = array_sum(array_column($cleared_dues, 'final_online_cash'));

    echo json_encode([
        "from"         => $from,
        "to"           => $to,
        "today_sales"  => $today_sales,
        "cleared_dues" => $cleared_dues,
        "summary"      => [
            "total_today_bills"        => count($today_sales),
            "total_today_sale"         => round($total_today_sale,         2),
            "total_today_cash"         => round($total_today_cash,         2),
            "total_today_online"       => round($total_today_online,       2),
            "total_today_final_cash"   => round($total_today_final_cash,   2),
            "total_today_final_online" => round($total_today_final_online, 2),
            "cleared_count"            => count($cleared_dues),
            "total_cleared_cash"       => round($total_cleared_cash,       2),
            "total_cleared_online"     => round($total_cleared_online,     2),
            "total_cleared_amt"        => round($total_cleared_cash + $total_cleared_online, 2),
        ]
    ]);
    exit;
}
// if ($action == 'get_activity_report') {

//     $from = mysqli_real_escape_string($conn, $_GET['from'] ?? date('Y-m-d'));
//     $to   = mysqli_real_escape_string($conn, $_GET['to'] ?? date('Y-m-d'));

//     // NEW SALES IN DATE RANGE
//     $sales_res = mysqli_query($conn,
//         "SELECT id, invoice_number, account_name, bill_number,
//                 transaction_date, delivery_date,
//                 total_amount,
//                 COALESCE(cash,0) AS cash,
//                 COALESCE(online_cash,0) AS online_cash,
//                 online_payment_mode,
//                 COALESCE(final_cash,0) AS final_cash,
//                 COALESCE(final_online_cash,0) AS final_online_cash,
//                 final_online_payment_mode,
//                 (total_amount
//                     - COALESCE(cash,0)
//                     - COALESCE(online_cash,0)
//                     - COALESCE(final_cash,0)
//                     - COALESCE(final_online_cash,0)
//                 ) AS balance_due
//          FROM transaction_list
//          WHERE master_data='sale'
//            AND transaction_date BETWEEN '$from' AND '$to'
//          ORDER BY id DESC");

//     $today_sales = mysqli_fetch_all($sales_res, MYSQLI_ASSOC);

//     // DUES CLEARED IN DATE RANGE
//     $cleared_res = mysqli_query($conn,
//         "SELECT id, invoice_number, account_name, bill_number,
//                 transaction_date,
//                 total_amount,
//                 COALESCE(cash,0) AS cash,
//                 COALESCE(online_cash,0) AS online_cash,
//                 online_payment_mode,
//                 COALESCE(final_cash,0) AS final_cash,
//                 COALESCE(final_online_cash,0) AS final_online_cash,
//                 final_online_payment_mode,
//                 final_payment_date,
//                 (total_amount
//                     - COALESCE(cash,0)
//                     - COALESCE(online_cash,0)
//                     - COALESCE(final_cash,0)
//                     - COALESCE(final_online_cash,0)
//                 ) AS balance_due
//          FROM transaction_list
//          WHERE master_data='sale'
//            AND final_payment_date BETWEEN '$from' AND '$to'
//            AND (COALESCE(final_cash,0) + COALESCE(final_online_cash,0)) > 0
//          ORDER BY id DESC");

//     $cleared_dues = mysqli_fetch_all($cleared_res, MYSQLI_ASSOC);

//     // SUMMARY TOTALS
//     $total_today_sale         = array_sum(array_column($today_sales, 'total_amount'));
//     $total_today_cash         = array_sum(array_column($today_sales, 'cash'));
//     $total_today_online       = array_sum(array_column($today_sales, 'online_cash'));
//     $total_today_final_cash   = array_sum(array_column($today_sales, 'final_cash'));
//     $total_today_final_online = array_sum(array_column($today_sales, 'final_online_cash'));

//     $total_cleared_cash = 0;
//     $total_cleared_online = 0;

//     foreach ($cleared_dues as $row) {
//         $total_cleared_cash += (float)$row['final_cash'];
//         $total_cleared_online += (float)$row['final_online_cash'];
//     }

//     echo json_encode([
//         "from"         => $from,
//         "to"           => $to,
//         "today_sales"  => $today_sales,
//         "cleared_dues" => $cleared_dues,
//         "summary"      => [
//             "total_today_bills"        => count($today_sales),
//             "total_today_sale"         => round($total_today_sale, 2),
//             "total_today_cash"         => round($total_today_cash, 2),
//             "total_today_online"       => round($total_today_online, 2),
//             "total_today_final_cash"   => round($total_today_final_cash, 2),
//             "total_today_final_online" => round($total_today_final_online, 2),

//             "cleared_count"            => count($cleared_dues),
//             "total_cleared_cash"       => round($total_cleared_cash, 2),
//             "total_cleared_online"     => round($total_cleared_online, 2),
//             "total_cleared_amt"        => round(
//                 $total_cleared_cash + $total_cleared_online,
//                 2
//             )
//         ]
//     ]);

//     exit;
// }
// ── SAVE ROLE (ADD OR UPDATE) ────────────────────────────────────
if ($action == 'save_role') {
    $data = json_decode(file_get_contents("php://input"), true);
    $id          = (int)($data['id'] ?? 0);
    $role_name   = mysqli_real_escape_string($conn, $data['role_name']   ?? '');
    $description = mysqli_real_escape_string($conn, $data['description'] ?? '');
    $permissions = mysqli_real_escape_string($conn, $data['permissions'] ?? '[]');
    $is_active   = (int)($data['is_active'] ?? 1);

    if (empty($role_name)) {
        echo json_encode(["status" => "error", "message" => "Role name is required"]);
        exit;
    }

    if ($id > 0) {
        $sql = "UPDATE roles SET
                    role_name   = '$role_name',
                    description = '$description',
                    permissions = '$permissions',
                    is_active   = $is_active
                WHERE id = $id";
    } else {
        $sql = "INSERT INTO roles (role_name, description, permissions, is_active)
                VALUES ('$role_name', '$description', '$permissions', $is_active)";
    }

    if (mysqli_query($conn, $sql)) {
        echo json_encode(["status" => "success", "message" => "Role saved successfully"]);
    } else {
        echo json_encode(["status" => "error", "message" => mysqli_error($conn)]);
    }
    exit;
}


// ── DELETE ROLE ──────────────────────────────────────────────────
if ($action == 'delete_role') {
    $id = (int)$_GET['id'];

    // Prevent deleting if users are assigned to this role
    $check = mysqli_query($conn, "SELECT COUNT(*) as cnt FROM users WHERE role_id = $id");
    $row   = mysqli_fetch_assoc($check);
    if ((int)$row['cnt'] > 0) {
        echo json_encode(["status" => "error", "message" => "Cannot delete: {$row['cnt']} user(s) assigned to this role. Reassign them first."]);
        exit;
    }

    mysqli_query($conn, "DELETE FROM roles WHERE id = $id");
    echo json_encode(["status" => "success", "message" => "Role deleted"]);
    exit;
}
if ($action == 'get_roles') {
    $sql = "SELECT * FROM roles ORDER BY id ASC";
    $res = mysqli_query($conn, $sql);
    echo json_encode(mysqli_fetch_all($res, MYSQLI_ASSOC));
    exit;
}
if ($action == 'get_detailed_stock_report') {
 
    $sql = "
        SELECT
            p.id,
            p.product_code,
            p.name,
            p.product_type,
            p.brand,
            p.model_name,
            p.color,
            p.size,
            p.material,
            p.shape,
            p.lens_type,
            p.refractive_index,
            p.purchase_price,
            p.sale_price,

            -- Current stock = total purchased - total sold (from store_details)
            COALESCE(sd_purchase.total_purchased, 0) - COALESCE(sd_sale.total_sold, 0) AS current_stock,

            -- Purchase value = current_stock * purchase_price
            ROUND(
                (COALESCE(sd_purchase.total_purchased, 0) - COALESCE(sd_sale.total_sold, 0))
                * COALESCE(p.purchase_price, 0), 2
            ) AS total_purchase_value,

            -- Sale value = current_stock * sale_price
            ROUND(
                (COALESCE(sd_purchase.total_purchased, 0) - COALESCE(sd_sale.total_sold, 0))
                * COALESCE(p.sale_price, 0), 2
            ) AS total_sale_value,

            -- Total purchased all time
            COALESCE(sd_purchase.total_purchased, 0) AS total_purchased,

            -- Total sold all time
            COALESCE(sd_sale.total_sold, 0) AS total_sold,

            -- Last purchase date
            sd_purchase.last_purchase_date,

            -- Last sale date
            sd_sale.last_sale_date,

            -- Last purchase price from store_details
            sd_purchase.last_purchase_price,

            -- Last sale price from store_details
            sd_sale.last_sale_price

        FROM products p

        -- Aggregate all purchases per product
        LEFT JOIN (
            SELECT
                product_id,
                SUM(quantity)            AS total_purchased,
                MAX(transaction_date)    AS last_purchase_date,
                MAX(purchase_price)      AS last_purchase_price
            FROM store_details
            WHERE master_data = 'purchase'
            GROUP BY product_id
        ) sd_purchase ON sd_purchase.product_id = p.id

        -- Aggregate all sales per product
        LEFT JOIN (
            SELECT
                product_id,
                SUM(quantity)            AS total_sold,
                MAX(transaction_date)    AS last_sale_date,
                MAX(sale_price)          AS last_sale_price
            FROM store_details
            WHERE master_data = 'sale'
            GROUP BY product_id
        ) sd_sale ON sd_sale.product_id = p.id

        ORDER BY p.product_type ASC, p.product_code ASC, p.brand ASC, p.name ASC
    ";
 
    $res = mysqli_query($conn, $sql);
    if (!$res) {
        echo json_encode(["status" => "error", "message" => mysqli_error($conn)]);
        exit;
    }
    echo json_encode(mysqli_fetch_all($res, MYSQLI_ASSOC));
    exit;
}
if ($action == 'get_sales_with_rx') {
    $from     = mysqli_real_escape_string($conn, $_GET['from']     ?? date('Y-m-d'));
    $to       = mysqli_real_escape_string($conn, $_GET['to']       ?? date('Y-m-d'));
    $customer = mysqli_real_escape_string($conn, $_GET['customer'] ?? '');
    $mobile   = mysqli_real_escape_string($conn, $_GET['mobile']   ?? '');
    $doctor   = mysqli_real_escape_string($conn, $_GET['doctor']   ?? '');

    $where = "tl.master_data = 'sale' AND tl.transaction_date BETWEEN '$from' AND '$to'";
    if (!empty($customer)) $where .= " AND tl.account_name LIKE '%$customer%'";
    if (!empty($mobile))   $where .= " AND tl.bill_number   LIKE '%$mobile%'";
    if (!empty($doctor))   $where .= " AND (tl.refer_name LIKE '%$doctor%' OR tl.id IN (SELECT transaction_id FROM store_details WHERE master_data='sale' AND refer_name LIKE '%$doctor%'))";

    // Get all matching transaction IDs first
    $id_res = mysqli_query($conn, "SELECT tl.id FROM transaction_list tl WHERE $where ORDER BY tl.transaction_date DESC, tl.id DESC");
    $ids = array_column(mysqli_fetch_all($id_res, MYSQLI_ASSOC), 'id');

    if (empty($ids)) {
        echo json_encode(["transactions" => [], "items" => []]);
        exit;
    }

    $id_list = implode(',', array_map('intval', $ids));

    // Transactions
    $t_res = mysqli_query($conn, "
        SELECT id, invoice_number, transaction_date, delivery_date,
               account_name, bill_number, age, refer_name, address,
               total_amount, cash, online_cash, online_payment_mode,
               final_cash, final_online_cash, final_online_payment_mode, final_payment_date,
               (total_amount - COALESCE(cash,0) - COALESCE(online_cash,0)
                - COALESCE(final_cash,0) - COALESCE(final_online_cash,0)) AS balance_due,
               dv_re_sph, dv_re_cyl, dv_re_axis, dv_re_pd, dv_re_va,
               dv_le_sph, dv_le_cyl, dv_le_axis, dv_le_pd, dv_le_va,
               nv_re_sph, nv_re_cyl, nv_re_axis, nv_re_pd, nv_re_va,
               nv_le_sph, nv_le_cyl, nv_le_axis, nv_le_pd, nv_le_va,
               add_re_sph, add_le_sph
        FROM transaction_list
        WHERE id IN ($id_list)
        ORDER BY transaction_date DESC, id DESC
    ");
    $transactions = mysqli_fetch_all($t_res, MYSQLI_ASSOC);

    // Items for those transactions
    $i_res = mysqli_query($conn, "
        SELECT sd.id, sd.transaction_id, sd.product_type, sd.product_code,
               sd.name, sd.brand, sd.lens_type, sd.refractive_index,
               sd.sale_price, sd.quantity, sd.refer_name,
               sd.dv_re_sph, sd.dv_re_cyl, sd.dv_re_axis, sd.dv_re_pd, sd.dv_re_va,
               sd.dv_le_sph, sd.dv_le_cyl, sd.dv_le_axis, sd.dv_le_pd, sd.dv_le_va,
               sd.nv_re_sph, sd.nv_re_cyl, sd.nv_re_axis, sd.nv_re_pd, sd.nv_re_va,
               sd.nv_le_sph, sd.nv_le_cyl, sd.nv_le_axis, sd.nv_le_pd, sd.nv_le_va,
               sd.add_re_sph, sd.add_r_cyl, sd.add_r_axis, sd.add_l_sph, sd.add_l_cyl,
               tl.invoice_number
        FROM store_details sd
        LEFT JOIN transaction_list tl ON tl.id = sd.transaction_id
        WHERE sd.transaction_id IN ($id_list) AND sd.master_data = 'sale'
        ORDER BY sd.transaction_id DESC, sd.id ASC
    ");
    $items = mysqli_fetch_all($i_res, MYSQLI_ASSOC);

    echo json_encode(["transactions" => $transactions, "items" => $items]);
    exit;
}
mysqli_close($conn);
?>