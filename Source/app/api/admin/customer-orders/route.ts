import {expectedOrigin} from "../../origin";
import {readAdminText} from "../bounded-text";
import {
  orderAccess,
  orderEnv
} from "../../../admin/orders/access";

const reply = (data: object, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store"
    }
  });

// Read only the requested page. Search across the full order history, including
// orders that have aged out of the first page. Keep both result sets in one batch.
export async function GET(request: Request) {
  if (await orderAccess() !== "owner") {
    return reply({ message: "Owner access required." }, 403);
  }
  const params=new URL(request.url).searchParams;
  const q=(params.get("q")??"").trim();
  const page=Number(params.get("page")??1);
  const status=params.get("status")??"All";
  if(!["All","New","Packed","Shipped","Delivered","Cancelled"].includes(status)||
     !Number.isSafeInteger(page)||page<1||page>1000000||q.length>180) {
    return reply({message:"Check the order filters."},400);
  }
  const pageSize=50;
  const matches = `(?='' OR instr(lower(id),lower(?))>0 OR
    instr(lower(customer_name),lower(?))>0 OR instr(lower(email),lower(?))>0
    OR instr(phone,?)>0 OR instr(lower(city),lower(?))>0 OR EXISTS(
     SELECT 1 FROM customer_order_items line WHERE line.order_id=customer_orders.id
     AND instr(lower(line.product_name||' '||line.size||' '||line.product_id),lower(?))>0))`;
  const where = matches+" AND (?='All' OR status=?)";
  const slice = " FROM customer_orders WHERE "+where+
    " ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?";
  const args=[q,q,q,q,q,q,q,status,status,pageSize,(page-1)*pageSize];
  const db=orderEnv.DB;
  const [rows,lines,stats]=await db.batch([
    db.prepare("SELECT *"+slice).bind(...args),
    db.prepare("SELECT * FROM customer_order_items WHERE order_id IN (SELECT id"+slice+") ORDER BY id").bind(...args),
    db.prepare("SELECT status, count(*) n FROM customer_orders WHERE "+matches+" GROUP BY status").bind(q,q,q,q,q,q,q)
  ]);
  const counts:Record<string,number>={All:0};
  for(const row of stats.results as {status:string;n:number}[]) {
    counts[row.status]=row.n; counts.All+=row.n;
  }
  return reply({orders:rows.results,items:lines.results,counts,page,pageSize,total:counts[status]??0});
}

export async function POST(request: Request) {
  if (await orderAccess() !== "owner") {
    return reply({
      message: "Owner access required."
    }, 403);
  }

  if (
    request.headers.get("origin") !==
      expectedOrigin(request) ||
    request.headers.get("content-type")?.split(";")[0]
      !== "application/json"
  ) {
    return reply({
      message: "Invalid request."
    }, 403);
  }

  let data;

  try {
    const bounded = await readAdminText(request,4096);
    if(bounded.ok===false)return reply({message:bounded.message},bounded.status);
    const raw=bounded.value;
    

    data = JSON.parse(raw);

    if (!data || typeof data !== "object" ||
        Array.isArray(data)) {
      throw new Error();
    }
  } catch {
    return reply({
      message: "Invalid request."
    }, 400);
  }

  const id = data.id;
  const status = data.status;

  const tracking =
    typeof data.tracking === "string"
      ? data.tracking.trim()
      : "";

  if (
    typeof id !== "string" ||
    !/^UNBLAK-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)
  ) {
    return reply({
      message: "Invalid order ID."
    }, 422);
  }

  // The existing SQLite triggers keep stock and the audit trail in the same write.
  // The main desk supplies the revision shown in its order detail. Keep legacy clients.
  const revision = data.revision;
  if (revision !== undefined && (!Number.isSafeInteger(revision) || revision < 0)) {
    return reply({ message: "Invalid order revision." }, 422);
  }
  const guard = revision === undefined ? "" : " AND revision = ?";
  const args = revision === undefined ? [] : [revision];
  let result;

  if (status === "Packed") {
    result = await orderEnv.DB.prepare(
      `UPDATE customer_orders
       SET status = 'Packed'
       WHERE id = ? AND status = 'New'` + guard
    ).bind(id,...args).run();

  } else if (status === "Shipped") {
    if (!tracking || tracking.length > 80 || /[\u0000-\u001F]/.test(tracking)) {
      return reply({
        message: "Enter a valid tracking number."
      }, 422);
    }

    result = await orderEnv.DB.prepare(
      `UPDATE customer_orders
       SET status = 'Shipped', tracking = ?
       WHERE id = ? AND status = 'Packed'` + guard
    ).bind(tracking, id,...args).run();

  } else if (status === "Delivered") {
    result = await orderEnv.DB.prepare(
      `UPDATE customer_orders
       SET status = 'Delivered'
       WHERE id = ? AND status = 'Shipped'` + guard
    ).bind(id,...args).run();

  } else if (status === "Cancelled") {
    result = await orderEnv.DB.prepare(
      `UPDATE customer_orders
       SET status = 'Cancelled'
       WHERE id = ?
       AND status IN ('New', 'Packed')` + guard
    ).bind(id,...args).run();

  } else {
    return reply({
      message: "Invalid order status."
    }, 422);
  }

  if (!result.meta.changes) {
    return reply({
      message: "Order not found or invalid status change."
    }, 409);
  }

  return reply({
    message: "Order updated successfully.",
    id,
    status
  });
}