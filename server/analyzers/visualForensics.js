import sharp from 'sharp';
import { extractPdfMetadata, bufferToBase64 } from '../utils/pdfProcessor.js';

export async function analyzeVisualForensics(fileBuffer, filename, isPDF) {
  const findings = [];
  let metadata = {};
  let pageImages = [];
  let elaImages = [];

  try {
    if (isPDF) {
      metadata = await extractPdfMetadata(fileBuffer);
      findings.push(...analyzeMetadataAnomalies(metadata, filename));
      findings.push(...analyzePdfStructure(fileBuffer, metadata));
      findings.push(...analyzeFontConsistency(metadata));
      const img = await createAnalysisImage(metadata);
      const elaResult = await performELA(img);
      if (elaResult) {
        elaImages.push(bufferToBase64(elaResult.elaImage));
        pageImages.push(bufferToBase64(elaResult.originalImage));
        findings.push(...elaResult.findings);
      }
    } else {
      const elaResult = await performELA(fileBuffer);
      if (elaResult) {
        elaImages.push(bufferToBase64(elaResult.elaImage));
        pageImages.push(bufferToBase64(elaResult.originalImage));
        findings.push(...elaResult.findings);
      }
    }
  } catch (error) {
    findings.push({ id:'vf-err', layer:'visual', type:'error', severity:'LOW',
      title:'Visual Analysis Incomplete', description:error.message, coordinates:null });
  }
  return { findings, metadata, pageImages, elaImages };
}

async function performELA(imageBuffer) {
  try {
    const orig = await sharp(imageBuffer).resize(800,null,{withoutEnlargement:true}).jpeg({quality:95}).toBuffer();
    const recomp = await sharp(imageBuffer).resize(800,null,{withoutEnlargement:true}).jpeg({quality:75}).toBuffer();
    const oP = await sharp(orig).raw().toBuffer({resolveWithObject:true});
    const rP = await sharp(recomp).raw().toBuffer({resolveWithObject:true});
    const w=oP.info.width, h=oP.info.height, ch=oP.info.channels;
    const diffBuf = Buffer.alloc(w*h*3);
    let totalDiff=0, maxDiff=0;
    const bs=32, bx=Math.ceil(w/bs), by=Math.ceil(h/bs);
    const bDiffs=new Array(bx*by).fill(0), bCounts=new Array(bx*by).fill(0);
    const minLen=Math.min(oP.data.length,rP.data.length);
    const pxCount=Math.floor(minLen/ch);
    for(let i=0;i<pxCount;i++){
      const oi=i*ch, di=i*3, x=i%w, y=Math.floor(i/w);
      const bxi=Math.floor(x/bs), byi=Math.floor(y/bs), bi=byi*bx+bxi;
      let pd=0;
      for(let c=0;c<3;c++){
        const d=Math.abs((oP.data[oi+c]||0)-(rP.data[oi+c]||0));
        diffBuf[di+c]=Math.min(255,d*10);
        pd+=d;
      }
      totalDiff+=pd; maxDiff=Math.max(maxDiff,pd);
      if(bi<bDiffs.length){bDiffs[bi]+=pd;bCounts[bi]++;}
    }
    const avgDiff=totalDiff/(pxCount||1);
    const elaImage=await sharp(diffBuf,{raw:{width:w,height:h,channels:3}}).png().toBuffer();
    const findings=[];
    const thresh=avgDiff*3;
    for(let iy=0;iy<by;iy++){for(let ix=0;ix<bx;ix++){
      const idx=iy*bx+ix;
      const ba=bCounts[idx]>0?bDiffs[idx]/bCounts[idx]:0;
      if(ba>thresh&&ba>15){
        findings.push({id:`ela-${ix}-${iy}`,layer:'visual',type:'ela_anomaly',
          severity:ba>thresh*2?'HIGH':'MEDIUM',
          title:'ELA Compression Anomaly',
          description:`Region at (${ix*bs},${iy*bs}) shows inconsistent compression (diff:${ba.toFixed(1)}), suggesting possible manipulation.`,
          coordinates:{x:ix*bs,y:iy*bs,width:bs,height:bs,imageWidth:w,imageHeight:h}
        });
      }
    }}
    if(avgDiff>20){
      findings.push({id:'ela-overall',layer:'visual',type:'ela_summary',
        severity:avgDiff>40?'HIGH':'MEDIUM',title:'Document Shows Signs of Editing',
        description:`Overall ELA deviation of ${avgDiff.toFixed(1)} (threshold:20) suggests the image may have been modified.`,coordinates:null});
    }
    return {elaImage,originalImage:await sharp(orig).png().toBuffer(),findings,avgDiff,maxDiff};
  } catch(e){console.error('ELA error:',e.message);return null;}
}

function analyzeMetadataAnomalies(metadata,filename){
  const f=[];
  if(metadata.creationDate&&metadata.modificationDate){
    const c=new Date(metadata.creationDate),m=new Date(metadata.modificationDate);
    if(c>m) f.push({id:'meta-date',layer:'visual',type:'metadata_anomaly',severity:'HIGH',
      title:'Suspicious Date Sequence',
      description:`Creation date (${c.toLocaleDateString()}) is AFTER modification date (${m.toLocaleDateString()}). Document metadata likely tampered.`,coordinates:null});
    const gap=(m-c)/(864e5);
    if(gap>1825) f.push({id:'meta-gap',layer:'visual',type:'metadata_anomaly',severity:'MEDIUM',
      title:'Unusual Date Gap',description:`${Math.round(gap)} day gap between creation and modification may indicate backdating.`,coordinates:null});
  }
  const susp=['PDFsam','FPDF','iText','PDFtk','Ghostscript','wkhtmltopdf'];
  if(metadata.producer){
    if(susp.some(t=>metadata.producer.toLowerCase().includes(t.toLowerCase())))
      f.push({id:'meta-prod',layer:'visual',type:'metadata_anomaly',severity:'MEDIUM',
        title:'Unusual PDF Producer',description:`Produced by "${metadata.producer}", a PDF manipulation tool.`,coordinates:null});
  }
  if(!metadata.author&&!metadata.creator)
    f.push({id:'meta-noauth',layer:'visual',type:'metadata_anomaly',severity:'LOW',
      title:'Missing Author Info',description:'No author/creator metadata. Official documents typically have this.',coordinates:null});
  return f;
}

function analyzePdfStructure(buf,meta){
  const f=[];
  if(meta.pageCount&&meta.fileSize){
    const bpp=meta.fileSize/meta.pageCount;
    if(bpp<1000) f.push({id:'struct-tiny',layer:'visual',type:'structural_anomaly',severity:'MEDIUM',
      title:'Unusually Small Pages',description:`${(bpp/1024).toFixed(1)}KB/page is very low, possibly stripped content.`,coordinates:null});
  }
  if(meta.pageSizes&&meta.pageSizes.length>1){
    const fp=meta.pageSizes[0];
    const inc=meta.pageSizes.filter(p=>Math.abs(p.width-fp.width)>10||Math.abs(p.height-fp.height)>10);
    if(inc.length>0) f.push({id:'struct-size',layer:'visual',type:'structural_anomaly',severity:'HIGH',
      title:'Inconsistent Page Dimensions',description:`${inc.length} page(s) differ in size, possibly spliced from different documents.`,coordinates:null});
  }
  return f;
}

function analyzeFontConsistency(meta){
  const f=[];
  if(meta.fonts&&meta.fonts.length>5)
    f.push({id:'font-many',layer:'visual',type:'font_anomaly',severity:'MEDIUM',
      title:'Excessive Font Variety',description:`${meta.fonts.length} fonts detected. Official docs typically use 1-3.`,coordinates:null});
  return f;
}

async function createAnalysisImage(metadata){
  const w=800,h=1100;
  const svg=`<svg width="${w}" height="${h}">
    <defs><linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#1a1a2e"/><stop offset="100%" style="stop-color:#16213e"/>
    </linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#bg)"/>
    <rect x="40" y="40" width="${w-80}" height="${h-80}" fill="none" stroke="#334155" stroke-width="2" rx="8"/>
    <text x="${w/2}" y="120" text-anchor="middle" font-family="Arial" font-size="28" fill="#e2e8f0" font-weight="bold">PDF Document Analysis</text>
    <text x="${w/2}" y="160" text-anchor="middle" font-family="Arial" font-size="16" fill="#94a3b8">${metadata.pageCount||'?'} pages | ${((metadata.fileSize||0)/1024).toFixed(1)} KB</text>
    <text x="100" y="250" font-family="monospace" font-size="14" fill="#94a3b8">Creator: ${metadata.creator||'Unknown'}</text>
    <text x="100" y="280" font-family="monospace" font-size="14" fill="#94a3b8">Producer: ${metadata.producer||'Unknown'}</text>
    <text x="100" y="310" font-family="monospace" font-size="14" fill="#94a3b8">Author: ${metadata.author||'Unknown'}</text>
  </svg>`;
  return sharp(Buffer.from(svg)).jpeg({quality:90}).toBuffer();
}
