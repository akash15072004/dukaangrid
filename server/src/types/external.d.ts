declare module 'multer' {
  import { RequestHandler } from 'express';
  interface MulterFile { filename:string; originalname:string; mimetype:string; size:number; path:string; }
  interface Options { storage?:any; limits?:any; fileFilter?:(req:any,file:any,cb:(error:Error|null,acceptFile?:boolean)=>void)=>void; }
  interface Multer { single(name:string):RequestHandler; }
  function multer(options?:Options):Multer;
  namespace multer { function diskStorage(options:any):any; }
  export default multer;
}
declare module 'nodemailer' { const nodemailer:any; export default nodemailer; }
declare namespace Express { namespace Multer { interface File { filename:string; originalname:string; mimetype:string; size:number; path:string; } } interface Request { file?: Multer.File; } }
