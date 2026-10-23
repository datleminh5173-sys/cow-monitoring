from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
import shutil, datetime

SRC = r"C:\Users\ADMIN\Downloads\TH_True_Milk_x_Sumo_Solutions_AI_Monitoring_Deck.pptx"
ts = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
BAK = SRC.replace(".pptx", f"_bak_{ts}.pptx")
shutil.copy2(SRC, BAK)
print("Backup created:", BAK)

# ---- palette (TH deck: black + gold) ----
BG     = RGBColor(0x00,0x00,0x00)
GOLD   = RGBColor(0xFF,0xDE,0x59)
GOLD2  = RGBColor(0xC9,0xA9,0x4A)
WHITE  = RGBColor(0xFF,0xFF,0xFF)
GREY   = RGBColor(0xAE,0xB6,0xC1)
CARD   = RGBColor(0x12,0x16,0x1C)
CARDH  = RGBColor(0x1A,0x20,0x29)
BORDER = RGBColor(0x33,0x3B,0x47)
BLACK  = RGBColor(0x0B,0x0D,0x10)
FONT = "Calibri"

prs = Presentation(SRC)
blank = prs.slide_layouts[6]

def new_slide():
    s = prs.slides.add_slide(blank)
    for sh in list(s.shapes):
        sh._element.getparent().remove(sh._element)
    s.background.fill.solid()
    s.background.fill.fore_color.rgb = BG
    return s

def card(s,x,y,w,h,fill=CARD,line=BORDER,lw=1.0,rounded=True,radius=0.06):
    shp = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE if rounded else MSO_SHAPE.RECTANGLE,
                             Inches(x),Inches(y),Inches(w),Inches(h))
    if rounded:
        try: shp.adjustments[0]=radius
        except Exception: pass
    if fill is None: shp.fill.background()
    else: shp.fill.solid(); shp.fill.fore_color.rgb=fill
    if line is None: shp.line.fill.background()
    else: shp.line.color.rgb=line; shp.line.width=Pt(lw)
    shp.shadow.inherit=False
    return shp

def _fill_tf(tf, lines, default_align, wrap=True):
    tf.word_wrap=wrap
    for m in ("margin_left","margin_right","margin_top","margin_bottom"):
        setattr(tf,m,0)
    for i,ln in enumerate(lines):
        p = tf.paragraphs[0] if i==0 else tf.add_paragraph()
        p.alignment = ln.get("align", default_align)
        if "space_after" in ln: p.space_after=Pt(ln["space_after"])
        if "space_before" in ln: p.space_before=Pt(ln["space_before"])
        if "line_spacing" in ln: p.line_spacing=ln["line_spacing"]
        r=p.add_run(); r.text=ln["text"]; f=r.font
        f.name=FONT; f.size=Pt(ln["size"]); f.bold=ln.get("bold",False)
        f.color.rgb=ln.get("color",WHITE)

def tb(s,x,y,w,h,lines,align=PP_ALIGN.LEFT,anchor=MSO_ANCHOR.TOP,wrap=True):
    box=s.shapes.add_textbox(Inches(x),Inches(y),Inches(w),Inches(h))
    tf=box.text_frame; tf.vertical_anchor=anchor
    _fill_tf(tf,lines,align,wrap)
    return box

def shape_text(shp,lines,align=PP_ALIGN.CENTER,anchor=MSO_ANCHOR.MIDDLE):
    tf=shp.text_frame; tf.vertical_anchor=anchor
    tf.margin_left=Inches(0.06); tf.margin_right=Inches(0.06)
    tf.margin_top=Inches(0.03); tf.margin_bottom=Inches(0.03)
    _fill_tf(tf,lines,align)
    return shp

def arrow(s,x,y,w,h,color=GOLD,shape=MSO_SHAPE.RIGHT_ARROW):
    a=s.shapes.add_shape(shape,Inches(x),Inches(y),Inches(w),Inches(h))
    a.fill.solid(); a.fill.fore_color.rgb=color; a.line.fill.background()
    a.shadow.inherit=False
    return a

def numchip(s,cx,cy,d,n,fill=GOLD,fg=BLACK,size=16):
    o=s.shapes.add_shape(MSO_SHAPE.OVAL,Inches(cx-d/2),Inches(cy-d/2),Inches(d),Inches(d))
    o.fill.solid(); o.fill.fore_color.rgb=fill; o.line.fill.background(); o.shadow.inherit=False
    shape_text(o,[{"text":str(n),"size":size,"bold":True,"color":fg}])
    return o

def header(s,title,subtitle,tag):
    tb(s,0.6,0.42,15.4,0.8,[{"text":title,"size":38,"bold":True,"color":GOLD}])
    tb(s,0.62,1.16,15.6,0.5,[{"text":subtitle,"size":15,"color":GREY}])
    c=card(s,16.75,0.5,2.85,0.6,fill=GOLD,line=None,radius=0.2)
    shape_text(c,[{"text":tag,"size":14,"bold":True,"color":BLACK}])
    bar=card(s,0.62,1.66,1.4,0.05,fill=GOLD,line=None,rounded=False)

# =================== DIAGRAM 1: 5-LAYER SYSTEM ARCHITECTURE ===================
def diagram_architecture():
    s = new_slide()
    header(s,
        "SYSTEM ARCHITECTURE",
        "Five integrated layers — from barn-floor sensors to cloud command, mirroring a SCADA-style industrial stack.",
        "ARCHITECTURE")
    layers = [
        ("L1", "FIELD / SENSING",   "RTSP cameras · barn environment & THI sensors · collar / activity tags",
            ["Multi-camera per barn", "Environmental telemetry"]),
        ("L2", "EDGE AI (Jetson)",  "On-site inference: detection, tracking, 16-kpt pose, kinematics — offline failover",
            ["NVIDIA Jetson Orin", "Local buffer & retry"]),
        ("L3", "COMPUTE PIPELINE",  "ByteTrack re-ID · kinematic angle θ · AHDB lameness scoring (0-3) @ 33 FPS",
            ["Real-time scoring", "Behavior analytics"]),
        ("L4", "PLATFORM SERVICES", "Alert triage · feeding-robot & sprinkler control · vet work-order routing",
            ["Smart alerting", "Actuator dispatch"]),
        ("L5", "CLOUD COMMAND",     "Central dashboard for 1,000+ barns · KPI counters · historical trace & API",
            ["Unified console", "Data warehouse / API"]),
    ]
    top=2.15; row_h=1.18; gap=0.16; x=0.62; w=15.1
    for i,(code,name,desc,chips) in enumerate(layers):
        y=top+i*(row_h+gap)
        card(s,x,y,w,row_h,fill=CARD,line=BORDER,lw=1.0)
        card(s,x,y,0.11,row_h,fill=GOLD,line=None,rounded=False)
        cc=card(s,x+0.32,y+0.30,0.95,0.58,fill=GOLD,line=None,radius=0.18)
        shape_text(cc,[{"text":code,"size":18,"bold":True,"color":BLACK}])
        tb(s,x+1.5,y+0.16,7.6,0.4,[{"text":name,"size":19,"bold":True,"color":GOLD}])
        tb(s,x+1.5,y+0.60,9.2,0.5,[{"text":desc,"size":13.5,"color":GREY}])
        for j,ch in enumerate(chips):
            yy=y+0.20+j*0.42
            chc=card(s,x+w-4.25,yy,3.95,0.36,fill=CARDH,line=BORDER,lw=0.75,radius=0.25)
            shape_text(chc,[{"text":"•  "+ch,"size":12.5,"color":WHITE,"align":PP_ALIGN.LEFT}])
        if i < len(layers)-1:
            arrow(s,x+w/2-0.16,y+row_h-0.02,0.32,gap+0.05,color=GOLD2,shape=MSO_SHAPE.UP_ARROW)
    n=card(s,0.62,9.35,15.1,0.62,fill=CARDH,line=GOLD,lw=1.0,radius=0.12)
    shape_text(n,[{"text":"Data flows UP the stack for insight ·  Commands flow DOWN for actuation — one closed loop across every barn.","size":14,"bold":True,"color":GOLD}])

# =================== DIAGRAM 2: CLOSED-LOOP OPERATIONS (6 STEPS) ===================
def diagram_workflow():
    s = new_slide()
    header(s,
        "CLOSED-LOOP OPERATIONS",
        "A six-step business loop that turns raw video into veterinary action — then feeds results back into the model.",
        "WORKFLOW")
    steps = [
        ("CAPTURE",   "RTSP streams ingested at the edge", "cameras · sensors"),
        ("DETECT",    "YOLO detection + ByteTrack re-ID",  "per-cow identity"),
        ("ANALYZE",   "16-kpt pose · spine arch θ",         "kinematics"),
        ("SCORE",     "AHDB lameness score 0-3",            "clinical flag"),
        ("ALERT",     "Prioritized inspection queue",       "vet work-order"),
        ("ACT & FEED","Treatment logged -> retrain data",   "model loop"),
    ]
    n=len(steps); x0=0.62; total_w=15.1; gapx=0.30
    cw=(total_w-gapx*(n-1))/n; top=2.15; ch=3.0
    for i,(title,desc,sub) in enumerate(steps):
        x=x0+i*(cw+gapx)
        card(s,x,top,cw,ch,fill=CARD,line=BORDER,lw=1.0)
        card(s,x,top,cw,0.10,fill=GOLD,line=None,rounded=False)
        numchip(s,x+cw/2,top+0.72,0.62,i+1,fill=GOLD,fg=BLACK,size=18)
        tb(s,x+0.10,top+1.18,cw-0.20,0.5,[{"text":title,"size":14,"bold":True,"color":GOLD,"align":PP_ALIGN.CENTER}])
        tb(s,x+0.10,top+1.66,cw-0.20,0.9,[{"text":desc,"size":12,"color":WHITE,"align":PP_ALIGN.CENTER,"line_spacing":1.05}])
        subc=card(s,x+0.10,top+ch-0.66,cw-0.20,0.44,fill=CARDH,line=BORDER,lw=0.75,radius=0.2)
        shape_text(subc,[{"text":sub,"size":11,"color":GREY}])
        if i<n-1:
            arrow(s,x+cw+0.02,top+ch/2-0.15,gapx-0.04,0.30,color=GOLD,shape=MSO_SHAPE.RIGHT_ARROW)
    fb=card(s,0.62,5.55,15.1,0.62,fill=CARDH,line=GOLD,lw=1.0,radius=0.12)
    shape_text(fb,[{"text":"↻   Outcomes from ACT & FEED return as labelled training data to DETECT — the loop improves accuracy every cycle.","size":13.5,"bold":True,"color":GOLD}])
    phases=[
        ("REAL-TIME","in-barn, on edge","detect · score · alert as cows move"),
        ("DAILY","herd review","triage queue · vet rounds · work-orders"),
        ("CONTINUOUS","platform","trends · retraining · ROI reporting"),
    ]
    py=6.45; pw=(total_w-2*0.3)/3
    for i,(t,st,dd) in enumerate(phases):
        px=x0+i*(pw+0.3)
        card(s,px,py,pw,1.55,fill=CARD,line=BORDER,lw=1.0)
        card(s,px,py,0.10,1.55,fill=GOLD,line=None,rounded=False)
        tb(s,px+0.28,py+0.18,pw-0.4,0.4,[{"text":t,"size":16,"bold":True,"color":GOLD}])
        tb(s,px+0.28,py+0.58,pw-0.4,0.35,[{"text":st,"size":12.5,"color":GREY,"bold":True}])
        tb(s,px+0.28,py+0.95,pw-0.4,0.5,[{"text":dd,"size":12,"color":WHITE}])

# =================== DIAGRAM 3: DEPLOYMENT TOPOLOGY ===================
def diagram_topology():
    s = new_slide()
    header(s,
        "DEPLOYMENT TOPOLOGY",
        "Cloud-edge-device coordination across 1,000+ barns, with secure remote access and offline resilience.",
        "TOPOLOGY")
    cols=[
        ("DEVICE","Per-barn hardware",GOLD,
            ["RTSP IP cameras (multi-angle)","THI / environment sensors","Activity & intake sensors","Feeding-robot & sprinkler actuators"]),
        ("EDGE","Jetson Orin node",GOLD,
            ["YOLO + ByteTrack inference","16-kpt pose & kinematics","Lameness scoring (0-3)","Offline buffer & auto-retry","Local actuator control"]),
        ("CLOUD","Sumo platform",GOLD,
            ["Central command dashboard","Multi-barn KPI & alerts","Historical data warehouse","Standard REST API","Model registry & OTA updates"]),
    ]
    x0=0.62; total_w=15.1; gx=0.55; cw=(total_w-2*gx)/3; top=2.1; ch=5.0
    for i,(name,sub,accent,items) in enumerate(cols):
        x=x0+i*(cw+gx)
        card(s,x,top,cw,ch,fill=CARD,line=BORDER,lw=1.0)
        card(s,x,top,cw,0.10,fill=accent,line=None,rounded=False)
        tb(s,x+0.2,top+0.22,cw-0.4,0.4,[{"text":name,"size":20,"bold":True,"color":accent}])
        tb(s,x+0.2,top+0.62,cw-0.4,0.3,[{"text":sub,"size":12.5,"color":GREY}])
        for j,it in enumerate(items):
            iy=top+1.25+j*0.72
            chip=card(s,x+0.22,iy,cw-0.44,0.6,fill=RGBColor(0x16,0x1B,0x22),line=BORDER,lw=0.75,radius=0.12)
            shape_text(chip,[{"text":it,"size":12.5,"color":WHITE}])
        if i<len(cols)-1:
            arrow(s,x+cw+0.05,top+ch/2-0.9,gx-0.10,0.3,color=GOLD,shape=MSO_SHAPE.RIGHT_ARROW)
            arrow(s,x+cw+0.05,top+ch/2+0.6,gx-0.10,0.3,color=GOLD2,shape=MSO_SHAPE.LEFT_ARROW)
    band=card(s,0.62,7.35,15.1,1.45,fill=CARDH,line=GOLD,lw=1.0,radius=0.06)
    tb(s,0.85,7.5,6.0,0.4,[{"text":"CONNECTIVITY & SECURITY","size":14,"bold":True,"color":GOLD}])
    items=["Cloudflare Tunnel - secure remote telemetry, no open ports",
           "RTSP over LAN - edge failover keeps barns running offline",
           "Role-based access - audit trail & compliance logging"]
    for j,it in enumerate(items):
        tb(s,0.9,7.9+j*0.3,11.0,0.3,[{"text":"•  "+it,"size":12.5,"color":WHITE}])
    tb(s,11.6,9.05,4.0,0.3,[{"text":"TH True Milk × Sumo Solutions","size":11,"color":GREY,"align":PP_ALIGN.RIGHT}])

diagram_architecture()
diagram_workflow()
diagram_topology()

prs.save(SRC)
print("Saved 3 diagram slides into:", SRC)
print("Total slides now:", len(prs.slides))



