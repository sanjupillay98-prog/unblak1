export type Passport={serial:string;product_name:string;size:string;materials:string;care:string;collection:string;issued_at:string;state:"Registered"|"Revoked"|"Inactive"};
export type RegistryItem={item_id:number;order_id:string;product_name:string;size:string;quantity:number;username:string;issued:number};
export type RegistryRecord=Passport & {item_id:number;unit_no:number};
export const serialPattern=/^UB-[A-F0-9]{32}$/;
