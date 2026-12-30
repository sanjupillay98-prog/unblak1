export type SavedAddress = {id:string;label:string;name:string;email:string;phone:string;address:string;city:string;state:string;pincode:string;country:"India"};
export const emptyAddress={label:"Home",name:"",email:"",phone:"",address:"",city:"",state:"",pincode:""};
export type AddressInput=typeof emptyAddress;
export function validAddress(a:AddressInput){return a.label.length>0&&a.label.length<=40&&a.name.length>0&&a.name.length<=100&&a.email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.email)&&/^[6-9][0-9]{9}$/.test(a.phone)&&a.address.length>=10&&a.address.length<=300&&a.city.length>0&&a.city.length<=80&&a.state.length>0&&a.state.length<=80&&/^[1-9][0-9]{5}$/.test(a.pincode)}
