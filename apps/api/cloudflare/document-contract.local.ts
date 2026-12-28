// Local test only. Never deploy.
import {extractDocument} from "./document-extract.ts";
import {createDocumentGateway} from "./document-gateway.mjs";
export default createDocumentGateway(extractDocument,{auth:{async getUser(token){return token==="fixture-document-user"?{data:{user:{id:"fixture",is_anonymous:false}}}:{error:true};}}});
