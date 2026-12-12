import mongoose, { Schema } from "mongoose";

const adminSchema = new Schema({
  name:{type:String,required:true,trim:true},
  email:{type:String,required:true,unique:true,lowercase:true,trim:true},
  passwordHash:{type:String,required:true},
  role:{type:String,enum:["founder","content_manager","marketing_manager","project_manager"],default:"founder"},
  active:{type:Boolean,default:true},
  lastLogin:{type:Date,default:null}
},{timestamps:true});

const contentSchema = new Schema({
  key:{type:String,required:true,unique:true,index:true},
  value:{type:Schema.Types.Mixed,required:true},
  status:{type:String,enum:["draft","published"],default:"published"},
  updatedBy:{type:Schema.Types.ObjectId,ref:"CorporateAdmin",default:null}
},{timestamps:true});

const inquirySchema = new Schema({
  fullName:{type:String,required:true,trim:true,maxlength:120},
  company:{type:String,trim:true,maxlength:160,default:""},
  email:{type:String,trim:true,lowercase:true,maxlength:160,default:""},
  phone:{type:String,trim:true,maxlength:30,default:""},
  service:{type:String,trim:true,maxlength:100,default:"Other"},
  budget:{type:String,trim:true,maxlength:80,default:""},
  details:{type:String,required:true,trim:true,maxlength:5000},
  status:{type:String,enum:["New","Contacted","In Discussion","Converted","Closed","Spam"],default:"New"},
  internalNotes:{type:String,default:"",maxlength:5000},
  additionalFields:{type:Schema.Types.Mixed,default:{}},
  source:{type:String,default:"website"}
},{timestamps:true});

const activitySchema = new Schema({
  admin:{type:Schema.Types.ObjectId,ref:"CorporateAdmin",default:null},
  action:{type:String,required:true},
  entity:{type:String,default:""},
  entityId:{type:String,default:""},
  metadata:{type:Schema.Types.Mixed,default:{}},
  ip:{type:String,default:""}
},{timestamps:true});

export const CorporateAdmin = mongoose.models.CorporateAdmin || mongoose.model("CorporateAdmin",adminSchema);
export const CorporateContent = mongoose.models.CorporateContent || mongoose.model("CorporateContent",contentSchema);
export const CorporateInquiry = mongoose.models.CorporateInquiry || mongoose.model("CorporateInquiry",inquirySchema);
export const CorporateActivity = mongoose.models.CorporateActivity || mongoose.model("CorporateActivity",activitySchema);
