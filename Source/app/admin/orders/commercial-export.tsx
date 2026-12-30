"use client";
import {useState} from "react";
import {csvText,downloadText} from "./commercial-files";
export function CommercialExport({name,columns,rows}:{name:string;columns:string[];rows:(string|number)[][]}){const [notice,setNotice]=useState("");return <div className="ub75-export"><button type="button" className="button secondary" disabled={!rows.length} onClick={()=>{try{downloadText(`UNBLAK-TEST-${name}-${new Date().toISOString().slice(0,10)}.csv`,csvText([columns,...rows]),"text/csv;charset=utf-8");setNotice("Test report download requested. Keep internal.")}catch{setNotice("Could not prepare the report.")}}}>Download test CSV</button><span role="status">{notice}</span></div>}
