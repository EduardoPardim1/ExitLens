import {it,expect} from "vitest";
import {accountKind,SPL_TOKEN_PROGRAM_ID} from "./rpc";
it("distinguishes account data from system wallets",()=>{
 const a={owner:"1".repeat(32),space:0,executable:false,data:{}};
 expect(accountKind(a)).toBe("System account");
 expect(accountKind({...a,space:80})).not.toBe("System account");
 expect(accountKind({...a,executable:true})).toBe("Executable program");
 for(const type of ["mint","account"])
   expect(accountKind({...a,owner:SPL_TOKEN_PROGRAM_ID,data:{parsed:{type}}})).toBe("Token "+type);
});
