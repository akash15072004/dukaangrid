import "dotenv/config";
import express,{Request,Response,NextFunction} from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import {CorporateAdmin,CorporateContent,CorporateInquiry,CorporateActivity} from "./models";
import {RecruitmentJob,JobApplication,RecruitmentInterview,RecruitmentOffer,RecruitmentEmailTemplate,RecruitmentEmailLog} from "./recruitmentModels";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import nodemailer from "nodemailer";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const app=express();
const PORT=Number(process.env.PORT||5001);
const JWT_SECRET=process.env.JWT_SECRET||"";
app.use(helmet());
app.use(cors({origin:(process.env.CLIENT_URL||"http://localhost:5173").split(","),credentials:true}));
app.use(express.json({limit:"2mb"}));
const uploadRoot=path.resolve(process.env.RESUME_STORAGE_PATH||"./private_uploads");
fs.mkdirSync(uploadRoot,{recursive:true});
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const teamPhotoUpload = multer({
storage: (multer as any).memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (_req: any, file: any, cb: any) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const ok =
      [".jpg", ".jpeg", ".png", ".webp", ".gif"].includes(ext) &&
      ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.mimetype);

    cb(ok ? null : new Error("Upload a JPG, PNG, WEBP or GIF image."), ok);
  }
});
const upload=multer({storage:multer.diskStorage({destination:(_req:any,_file:any,cb:any)=>cb(null,uploadRoot),filename:(_req:any,file:any,cb:any)=>cb(null,crypto.randomUUID()+path.extname(file.originalname).toLowerCase())}),limits:{fileSize:Number(process.env.MAX_RESUME_BYTES||5242880)},fileFilter:(_req:any,file:any,cb:any)=>{const ext=path.extname(file.originalname).toLowerCase();cb(null,[".pdf",".doc",".docx"].includes(ext)&&["application/pdf","application/msword","application/vnd.openxmlformats-officedocument.wordprocessingml.document"].includes(file.mimetype));}});
const mailer=()=>{if(!process.env.SMTP_HOST||!process.env.SMTP_USER||!process.env.SMTP_PASS) return null;return nodemailer.createTransport({host:process.env.SMTP_HOST,port:Number(process.env.SMTP_PORT||587),secure:process.env.SMTP_SECURE==="true",auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASS}});};
const makeSlug=(v:string)=>v.toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const stages=["NEW APPLICATION","INITIAL SCREENING","SHORTLISTED","INTERVIEW SCHEDULED","INTERVIEW IN PROGRESS","INTERVIEW PASSED","FINAL SELECTION","OFFER SENT","OFFER ACCEPTED","HIRED","REJECTED","ON HOLD","CANDIDATE WITHDRAWN","NO RESPONSE"];

type AdminRequest=Request & {admin?:any};
const auth=(req:AdminRequest,res:Response,next:NextFunction)=>{
  const token=(req.headers.authorization||"").replace(/^Bearer\s+/i,"");
  if(!token||!JWT_SECRET) return res.status(401).json({message:"Authentication required"});
  try { const payload:any=jwt.verify(token,JWT_SECRET); req.admin={id:payload.id,role:payload.role}; next(); }
  catch { return res.status(401).json({message:"Invalid or expired session"}); }
};
const allow=(...roles:string[])=>(req:AdminRequest,res:Response,next:NextFunction)=>{
  if(!req.admin||!roles.includes(req.admin.role)) return res.status(403).json({message:"Insufficient permission"});
  next();
};
const log=async(req:AdminRequest,action:string,entity="",entityId="",metadata={})=>{
  await CorporateActivity.create({admin:req.admin?.id||null,action,entity,entityId,metadata,ip:req.ip});
};

const seedContent=[
 {key:"site",value:{name:"DukaanGrid",tagline:"Empowering Businesses Through Technology.",description:"An emerging technology-driven business delivering digital solutions, software development services and technology-powered platforms.",email:"",phone:"",website:"",linkedin:"",instagram:"",facebook:"",logo:""}},
 {key:"home",value:{headline:"Building Digital Solutions. Driving Business Innovation.",description:"We help businesses transform ideas into powerful digital experiences through innovative software development, modern web solutions and scalable technology platforms.",ctaPrimary:"Explore Our Services",ctaSecondary:"Discuss Your Project"}},
 {key:"about",value:{intro:"DukaanGrid is an emerging technology-driven business focused on delivering innovative digital solutions, software development services and technology-powered business platforms.",mission:"To simplify digital transformation, develop impactful technology solutions and create opportunities for businesses through innovation.",vision:"To become a trusted technology and digital solutions company that empowers businesses, supports entrepreneurs and makes technology more accessible.",values:["Innovation","Integrity","Quality","Collaboration","Customer Focus","Continuous Growth"]}},
 {key:"services",value:[
  ["Web Development","Modern, responsive and fast websites tailored to business requirements."],
  ["Website Design","Corporate websites, business websites, portfolios and landing pages."],
  ["E-commerce Development","Customized commerce platforms and integrations for businesses."],
  ["Custom Software Development","Software and web applications designed around operational workflows."],
  ["SaaS Development","Scalable cloud-based platforms and subscription applications."],
  ["UI/UX Design","Intuitive, accessible and user-friendly digital experiences."],
  ["Business Automation","Automation to simplify workflows and reduce repetitive work."],
  ["Digital Transformation","Practical digital adoption for traditional and modern businesses."]
 ].map((x,i)=>({id:String(i+1),title:x[0],description:x[1],active:true}))},
 {key:"industries",value:["Startups and Entrepreneurs","Retail and E-commerce","Education and EdTech","Healthcare and Wellness","Professional Services","Small and Medium Businesses","Technology Companies","Local Businesses"].map((x,i)=>({id:String(i+1),title:x,description:"Customized digital solutions shaped around the needs of this industry."}))},
 {key:"technologies",value:{Frontend:["React.js","JavaScript","TypeScript","HTML5","CSS3","Tailwind CSS"],Backend:["Node.js","Express.js","Python","FastAPI","REST APIs"],Database:["MongoDB","PostgreSQL","MySQL"],Tools:["Git","GitHub","Vite","Docker","Cloud Technologies"]}},
 {key:"portfolio",value:[]},
 {key:"team",value:[]},
 {key:"process",value:["Discovery","Planning","Design","Development","Testing","Delivery and Support"].map((x,i)=>({step:i+1,title:x,description:["Understand business goals and requirements.","Define scope, architecture and timeline.","Create wireframes and user-friendly interfaces.","Build reliable and scalable solutions.","Validate functionality, performance and responsiveness.","Deploy and provide agreed support."][i]}))},
 {key:"marketplace",value:{title:"Bringing Local Businesses Into the Digital World.",description:"DukaanGrid is developing a local commerce marketplace initiative designed to connect customers with nearby stores and retailers. The marketplace is a separate product; this corporate website does not provide shopping or delivery features."}},
 {key:"legal",value:{privacy:"Privacy policy content must be reviewed and approved before publication.",terms:"Terms and conditions content must be reviewed and approved before publication."}},
 {key:"privacyPolicy",value:"Privacy Policy content must be reviewed and approved before publication."}
];

async function bootstrap(){
  if(!JWT_SECRET||JWT_SECRET.length<32) throw new Error("Set JWT_SECRET to at least 32 characters.");
  if(!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required.");
  await mongoose.connect(process.env.MONGODB_URI);
  for(const item of seedContent) await CorporateContent.updateOne({key:item.key},{$setOnInsert:{...item,status:"published"}},{upsert:true});
  const email=String(process.env.FOUNDER_EMAIL||"").trim().toLowerCase();
  const password=String(process.env.FOUNDER_PASSWORD||"");
  if(email&&password){
    const existing=await CorporateAdmin.findOne({email});
    if(!existing){
      await CorporateAdmin.create({name:"Founder",email,passwordHash:await bcrypt.hash(password,12),role:"founder"});
      console.log("Founder account provisioned from environment.");
    }
  } else console.warn("Founder account not provisioned: set FOUNDER_EMAIL and FOUNDER_PASSWORD.");
}

app.get("/api/health",(_req,res)=>res.json({ok:true,service:"dukaangrid-corporate-api"}));
app.get("/api/public/content",async(_req,res)=>{
  const docs=await CorporateContent.find({status:"published"}).lean();
  res.json(Object.fromEntries(docs.map((d:any)=>[d.key,d.value])));
});
app.post("/api/public/inquiries",async(req,res)=>{
  const {fullName,company,email,phone,service,budget,details,website,...rest}=req.body||{};
  if(website) return res.status(400).json({message:"Invalid submission"});
  if(!fullName||String(fullName).trim().length<2||!details||String(details).trim().length<10)
    return res.status(400).json({message:"Please provide your name and project details (at least 10 characters)."});
  if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email))) return res.status(400).json({message:"Enter a valid email address."});
  const item=await CorporateInquiry.create({fullName,company,email,phone,service,budget,details,additionalFields:Object.fromEntries(Object.entries(rest).filter(([k,v])=>!k.startsWith("_")&&v!==undefined&&v!==""))});
  res.status(201).json({message:"Your inquiry has been received.",id:item._id});
});

app.post("/api/admin/login",async(req,res)=>{
  const email=String(req.body?.email||"").trim().toLowerCase();
  const password=String(req.body?.password||"");
  const admin=await CorporateAdmin.findOne({email,active:true});
  if(!admin||!(await bcrypt.compare(password,admin.passwordHash))) return res.status(401).json({message:"Invalid email or password."});
  admin.lastLogin=new Date(); await admin.save();
  const token=jwt.sign({id:admin._id.toString(),role:admin.role},JWT_SECRET,{expiresIn:"8h"});
  res.json({token,user:{id:admin._id,name:admin.name,email:admin.email,role:admin.role}});
});
app.get("/api/admin/me",auth,async(req:AdminRequest,res)=>{
  const admin=await CorporateAdmin.findById(req.admin.id).select("name email role active");
  if(!admin||!admin.active) return res.status(401).json({message:"Account unavailable"});
  res.json(admin);
});
app.get("/api/admin/overview",auth,allow("founder","content_manager","marketing_manager","project_manager"),async(_req,res)=>{
  const [inquiries,newInquiries,services,projects,team]=await Promise.all([
    CorporateInquiry.countDocuments(),CorporateInquiry.countDocuments({status:"New"}),
    CorporateContent.findOne({key:"services"}),CorporateContent.findOne({key:"portfolio"}),CorporateContent.findOne({key:"team"})
  ]);
  res.json({inquiries,newInquiries,services:(services?.value||[]).filter((x:any)=>x.active!==false).length,projects:(projects?.value||[]).filter((x:any)=>x.published).length,team:(team?.value||[]).filter((x:any)=>x.published).length});
});
app.post(
  "/api/admin/team-photo",
  auth,
  allow("founder", "content_manager", "marketing_manager"),
  teamPhotoUpload.single("photo"),
  async (req: AdminRequest, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: "Choose a JPG, PNG, WEBP or GIF image (maximum 3 MB)."
        });
      }

      const required = [
        "CLOUDINARY_CLOUD_NAME",
        "CLOUDINARY_API_KEY",
        "CLOUDINARY_API_SECRET"
      ];

      if (required.some((key) => !process.env[key])) {
        return res.status(503).json({
          message: "Cloudinary storage is not configured."
        });
      }

      const uploaded: any = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: "dukaangrid/team",
            resource_type: "image"
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );

        stream.end(req.file!.buffer);
      });

      await log(
        req,
        "team_photo_uploaded",
        "team_photo",
        uploaded.public_id,
        {
          size: req.file.size,
          mimetype: req.file.mimetype
        }
      );

      return res.status(201).json({
        photoUrl: uploaded.secure_url,
        filename: uploaded.public_id
      });
    } catch (error) {
      console.error("Cloudinary team photo upload failed:", error);
      return res.status(500).json({
        message: "Photo upload failed. Please try again."
      });
    }
  }
);
app.get("/api/admin/content",auth,allow("founder","content_manager","marketing_manager","project_manager"),async(_req,res)=>{
  const docs=await CorporateContent.find().lean(); res.json(docs);
});
app.put("/api/admin/content/:key",auth,allow("founder","content_manager","marketing_manager","project_manager"),async(req:AdminRequest,res)=>{
  const allowed=["site","home","about","services","industries","technologies","portfolio","team","process","marketplace","legal","privacyPolicy"];
  if(!allowed.includes(req.params.key)) return res.status(404).json({message:"Content section not found"});
  const status=req.body?.status==="draft"?"draft":"published";
  const doc=await CorporateContent.findOneAndUpdate({key:req.params.key},{$set:{value:req.body?.value,status,updatedBy:req.admin.id}},{new:true,upsert:true});
  await log(req,`content_${status}`,req.params.key,String(doc._id));
  res.json(doc);
});
app.get("/api/admin/inquiries",auth,allow("founder","content_manager","marketing_manager","project_manager"),async(req,res)=>{
  const q=String(req.query.q||""); const status=String(req.query.status||"");
  const filter:any={};
  if(status) filter.status=status;
  if(q) filter.$or=[{fullName:new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"i")},{email:new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"i")},{company:new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"i")}];
  const items=await CorporateInquiry.find(filter).sort({createdAt:-1}).limit(300).lean(); res.json(items);
});
app.patch("/api/admin/inquiries/:id",auth,allow("founder","content_manager"),async(req:AdminRequest,res)=>{
  const allowed=["New","Contacted","In Discussion","Converted","Closed","Spam"];
  const update:any={};
  if(allowed.includes(req.body?.status)) update.status=req.body.status;
  if(typeof req.body?.internalNotes==="string") update.internalNotes=req.body.internalNotes.slice(0,5000);
  const item=await CorporateInquiry.findByIdAndUpdate(req.params.id,{$set:update},{new:true});
  if(!item) return res.status(404).json({message:"Inquiry not found"});
  await log(req,"inquiry_updated","inquiry",String(item._id),update); res.json(item);
});
app.get("/api/admin/activity",auth,allow("founder"),async(_req,res)=>{
  res.json(await CorporateActivity.find().sort({createdAt:-1}).limit(100).populate("admin","name email").lean());
});
app.get("/api/admin/inquiries.csv",auth,allow("founder","content_manager"),async(_req,res)=>{
  const rows=await CorporateInquiry.find().sort({createdAt:-1}).limit(5000).lean();
  const esc=(v:any)=>`"${String(v??"").replace(/"/g,'""')}"`;
  const csv=["Name,Company,Email,Phone,Service,Budget,Status,Details,Additional fields,Created",...rows.map((x:any)=>[x.fullName,x.company,x.email,x.phone,x.service,x.budget,x.status,x.details,JSON.stringify(x.additionalFields||{}),x.createdAt].map(esc).join(","))].join("\n");
  res.setHeader("Content-Type","text/csv");res.setHeader("Content-Disposition",'attachment; filename="dukaangrid-inquiries.csv"');res.send(csv);
});

// ---------------- Recruitment / ATS ----------------
app.get("/api/public/jobs",async(_req,res)=>{const now=new Date();const jobs=await RecruitmentJob.find({status:"published",$or:[{deadline:null},{deadline:{$gte:now}}]}).sort({publishedAt:-1}).select("jobId slug title department employmentType workMode location experience salary openings description responsibilities requiredSkills qualifications preferredSkills deadline publishedAt").lean();res.json(jobs);});
app.get("/api/public/jobs/:slug",async(req,res)=>{const job=await RecruitmentJob.findOne({slug:req.params.slug,status:"published",$or:[{deadline:null},{deadline:{$gte:new Date()}}]}).lean();if(!job)return res.status(404).json({message:"Job not found or no longer accepting applications."});res.json(job);});
app.post("/api/public/jobs/:slug/apply",upload.single("resume"),async(req,res)=>{try{const job=await RecruitmentJob.findOne({slug:req.params.slug,status:"published",$or:[{deadline:null},{deadline:{$gte:new Date()}}]});if(!job)return res.status(404).json({message:"This vacancy is no longer accepting applications."});const b=req.body||{};if(!b.fullName||!b.email||!b.phone||!b.qualification||!b.consent||!req.file)return res.status(400).json({message:"Complete all required fields, upload a resume and accept the consent."});if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email))return res.status(400).json({message:"Enter a valid email address."});const recent=await JobApplication.findOne({job:job._id,email:String(b.email).toLowerCase(),createdAt:{$gte:new Date(Date.now()-10*60*1000)}});if(recent){if(req.file)fs.unlink(req.file.path,()=>{});return res.status(409).json({message:`An application was already received recently. Your Application ID is ${recent.applicationId}.`});}const applicationId="DG-APP-"+new Date().getFullYear()+"-"+crypto.randomBytes(4).toString("hex").toUpperCase();const appItem=await JobApplication.create({...b,consent:b.consent==="true",job:job._id,jobId:job.jobId,jobTitle:job.title,applicationId,resume:{filename:req.file.filename,originalName:req.file.originalname,mimetype:req.file.mimetype,size:req.file.size},status:"NEW APPLICATION",timeline:[{status:"NEW APPLICATION",note:"Application received",by:"System"}]});const transport=mailer();if(transport&&process.env.MAIL_FROM){try{await transport.sendMail({from:process.env.MAIL_FROM,to:appItem.email,subject:`Application received – ${job.title}`,text:`Hello ${appItem.fullName},\n\nThank you for applying to DukaanGrid. Your application has been received. Application ID: ${applicationId}.\n\nOur recruitment team will review your profile.\n\nDukaanGrid Recruitment`});}catch(e:any){console.error("Candidate acknowledgement email failed",e.message);}}if(transport&&process.env.RECRUITMENT_NOTIFY_EMAIL){try{await transport.sendMail({from:process.env.MAIL_FROM,to:process.env.RECRUITMENT_NOTIFY_EMAIL,subject:`New application: ${job.title}`,text:`New application received\nCandidate: ${appItem.fullName}\nEmail: ${appItem.email}\nPhone: ${appItem.phone}\nApplication ID: ${applicationId}`});}catch(e:any){console.error("Recruitment notification failed",e.message);}}res.status(201).json({message:"Thank you for applying to DukaanGrid. Your application has been successfully received.",applicationId});}catch(e:any){if(req.file)fs.unlink(req.file.path,()=>{});console.error(e);res.status(400).json({message:e.message||"Unable to submit application."});}});
app.get("/api/admin/recruitment/overview",auth,allow("founder"),async(_req,res)=>{const [jobs,applications,interviews,offers,hired,newApps]=await Promise.all([RecruitmentJob.countDocuments(),JobApplication.countDocuments(),RecruitmentInterview.countDocuments({status:"Scheduled",date:{$gte:new Date()}}),RecruitmentOffer.countDocuments({status:"Sent"}),JobApplication.countDocuments({status:"HIRED"}),JobApplication.countDocuments({status:"NEW APPLICATION"})]);res.json({jobs,applications,interviews,offers,hired,newApps});});
app.get("/api/admin/recruitment/jobs",auth,allow("founder"),async(_req,res)=>res.json(await RecruitmentJob.find().sort({createdAt:-1}).lean()));
app.post("/api/admin/recruitment/jobs",auth,allow("founder"),async(req:AdminRequest,res)=>{const b=req.body||{};if(!b.title||!b.department||!b.description)return res.status(400).json({message:"Job title, department and description are required."});const slug=makeSlug(b.title)+"-"+crypto.randomBytes(3).toString("hex");const job=await RecruitmentJob.create({...b,jobId:"DG-JOB-"+Date.now().toString().slice(-8),slug,createdBy:req.admin.id,status:b.status==="published"?"published":"draft",publishedAt:b.status==="published"?new Date():null});await log(req,"job_created","job",String(job._id));res.status(201).json(job);});
app.patch("/api/admin/recruitment/jobs/:id",auth,allow("founder"),async(req:AdminRequest,res)=>{const update={...req.body};delete update._id;delete update.jobId;delete update.slug;if(update.status==="published")update.publishedAt=new Date();const job=await RecruitmentJob.findByIdAndUpdate(req.params.id,{$set:update},{new:true,runValidators:true});if(!job)return res.status(404).json({message:"Job not found"});await log(req,"job_updated","job",String(job._id),update);res.json(job);});
app.delete("/api/admin/recruitment/jobs/:id",auth,allow("founder"),async(req:AdminRequest,res)=>{const job=await RecruitmentJob.findByIdAndUpdate(req.params.id,{status:"archived"},{new:true});if(!job)return res.status(404).json({message:"Job not found"});await log(req,"job_archived","job",String(job._id));res.json({message:"Job archived; applications retained."});});
app.get("/api/admin/recruitment/applications",auth,allow("founder"),async(req,res)=>{const filter:any={};if(req.query.status)filter.status=req.query.status;if(req.query.job)filter.job=req.query.job;if(req.query.q){const q=String(req.query.q);filter.$or=[{fullName:new RegExp(q,"i")},{email:new RegExp(q,"i")},{applicationId:new RegExp(q,"i")},{jobTitle:new RegExp(q,"i")}];}res.json(await JobApplication.find(filter).sort({createdAt:-1}).limit(1000).populate("job","title jobId").lean());});
app.get("/api/admin/recruitment/applications/:id",auth,allow("founder"),async(req,res)=>{const item:any=await JobApplication.findById(req.params.id).populate("job").lean();if(!item)return res.status(404).json({message:"Application not found"});const [interviews,offers,emails]=await Promise.all([RecruitmentInterview.find({application:item._id}).sort({date:1}).lean(),RecruitmentOffer.find({application:item._id}).sort({createdAt:-1}).lean(),RecruitmentEmailLog.find({application:item._id}).sort({createdAt:-1}).lean()]);res.json({application:item,interviews,offers,emails});});
app.get("/api/admin/recruitment/resume/:id",auth,allow("founder"),async(req,res)=>{const item=await JobApplication.findById(req.params.id).select("resume fullName");if(!item?.resume?.filename)return res.status(404).json({message:"Resume not found"});const file=path.resolve(uploadRoot,item.resume.filename);if(!file.startsWith(uploadRoot+path.sep)||!fs.existsSync(file))return res.status(404).json({message:"Resume file unavailable"});res.download(file,item.resume.originalName);});
app.patch("/api/admin/recruitment/applications/:id",auth,allow("founder"),async(req:AdminRequest,res)=>{const item=await JobApplication.findById(req.params.id);if(!item)return res.status(404).json({message:"Application not found"});const {status,internalNotes,assignedRecruiter,rejectionReason}=req.body||{};if(status&&stages.includes(status)&&status!==item.status){item.status=status;item.timeline.push({status,note:"Status updated by administrator",by:req.admin.id,at:new Date()} as any);}if(typeof internalNotes==="string")item.internalNotes=internalNotes;if(typeof assignedRecruiter==="string")item.assignedRecruiter=assignedRecruiter;if(typeof rejectionReason==="string")item.rejectionReason=rejectionReason;await item.save();await log(req,"candidate_updated","application",String(item._id),{status:item.status});res.json(item);});
app.post("/api/admin/recruitment/interviews",auth,allow("founder"),async(req:AdminRequest,res)=>{const b=req.body||{};const date=new Date(b.date);if(!b.application||!b.round||!Number.isFinite(date.getTime()))return res.status(400).json({message:"Application, round and valid date are required."});const conflict=await RecruitmentInterview.findOne({status:"Scheduled",date:{$gte:new Date(date.getTime()-60*60*1000),$lte:new Date(date.getTime()+60*60*1000)},interviewer:b.interviewer});if(conflict)return res.status(409).json({message:"This interviewer already has an interview scheduled within one hour."});const interview=await RecruitmentInterview.create({...b,date});await JobApplication.findByIdAndUpdate(b.application,{$set:{status:"INTERVIEW SCHEDULED"},$push:{timeline:{status:"INTERVIEW SCHEDULED",note:`${b.round} scheduled`,by:req.admin.id,at:new Date()}}});await log(req,"interview_scheduled","interview",String(interview._id));res.status(201).json(interview);});
app.get("/api/admin/recruitment/interviews",auth,allow("founder"),async(_req,res)=>res.json(await RecruitmentInterview.find().sort({date:1}).populate("application","applicationId fullName jobTitle email").lean()));
app.patch("/api/admin/recruitment/interviews/:id",auth,allow("founder"),async(req,res)=>{const item=await RecruitmentInterview.findByIdAndUpdate(req.params.id,{$set:req.body},{new:true,runValidators:true});if(!item)return res.status(404).json({message:"Interview not found"});res.json(item);});
app.get("/api/admin/recruitment/offers",auth,allow("founder"),async(_req,res)=>res.json(await RecruitmentOffer.find().sort({createdAt:-1}).populate("application","applicationId fullName jobTitle email").lean()));
app.post("/api/admin/recruitment/offers",auth,allow("founder"),async(req:AdminRequest,res)=>{const offer=await RecruitmentOffer.create(req.body);await JobApplication.findByIdAndUpdate(offer.application,{$set:{status:"OFFER SENT"},$push:{timeline:{status:"OFFER SENT",note:"Offer created",by:req.admin.id,at:new Date()}}});await log(req,"offer_created","offer",String(offer._id));res.status(201).json(offer);});
app.patch("/api/admin/recruitment/offers/:id",auth,allow("founder"),async(req:AdminRequest,res)=>{const offer=await RecruitmentOffer.findByIdAndUpdate(req.params.id,{$set:req.body},{new:true,runValidators:true});if(!offer)return res.status(404).json({message:"Offer not found"});const status=offer.status==="Accepted"?"OFFER ACCEPTED":offer.status==="Declined"?"REJECTED":offer.status==="Sent"?"OFFER SENT":null;if(status)await JobApplication.findByIdAndUpdate(offer.application,{$set:{status},$push:{timeline:{status,note:`Offer ${offer.status.toLowerCase()}`,by:req.admin.id,at:new Date()}}});res.json(offer);});
app.get("/api/admin/recruitment/reports",auth,allow("founder"),async(_req,res)=>{const [byStatus,byJob,total]=await Promise.all([JobApplication.aggregate([{$group:{_id:"$status",count:{$sum:1}}}]),JobApplication.aggregate([{$group:{_id:"$jobTitle",count:{$sum:1}}},{$sort:{count:-1}}]),JobApplication.countDocuments()]);res.json({total,byStatus,byJob});});
app.get("/api/admin/recruitment/templates",auth,allow("founder"),async(_req,res)=>res.json(await RecruitmentEmailTemplate.find().sort({name:1}).lean()));
app.post("/api/admin/recruitment/templates",auth,allow("founder"),async(req,res)=>{const item=await RecruitmentEmailTemplate.findOneAndUpdate({name:req.body.name},{$set:req.body},{upsert:true,new:true});res.json(item);});
app.post("/api/admin/recruitment/email",auth,allow("founder"),async(req:AdminRequest,res)=>{const {applicationId,to,subject,body}=req.body||{};if(!to||!subject||!body)return res.status(400).json({message:"Recipient, subject and message are required."});const transport=mailer();if(!transport||!process.env.MAIL_FROM)return res.status(503).json({message:"SMTP is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and MAIL_FROM."});try{const result=await transport.sendMail({from:process.env.MAIL_FROM,to,subject,text:body});const entry=await RecruitmentEmailLog.create({application:applicationId||null,recipient:to,sender:process.env.MAIL_FROM,subject,body,status:"accepted",providerMessageId:result.messageId,sentBy:req.admin.id});res.json({message:"Email accepted by SMTP provider.",messageId:result.messageId,log:entry});}catch(e:any){await RecruitmentEmailLog.create({application:applicationId||null,recipient:to,sender:process.env.MAIL_FROM,subject,body,status:"failed",error:e.message,sentBy:req.admin.id});res.status(502).json({message:"Email provider rejected the message.",error:e.message});}});
app.get("/api/admin/recruitment/export.csv",auth,allow("founder"),async(_req,res)=>{const rows=await JobApplication.find().sort({createdAt:-1}).lean();const esc=(v:any)=>`"${String(v??"").replace(/"/g,'""')}"`;const csv=["Application ID,Name,Email,Phone,Job,Status,Experience,Applied",...rows.map((x:any)=>[x.applicationId,x.fullName,x.email,x.phone,x.jobTitle,x.status,x.totalExperience,x.createdAt].map(esc).join(","))].join("\n");res.type("text/csv").attachment("dukaangrid-recruitment.csv").send(csv);});

app.use((err:any,_req:Request,res:Response,_next:NextFunction)=>{console.error(err);res.status(500).json({message:"Internal server error"});});

bootstrap().then(()=>app.listen(PORT,()=>console.log(`DukaanGrid corporate API listening on ${PORT}`))).catch(e=>{console.error(e);process.exit(1);});
