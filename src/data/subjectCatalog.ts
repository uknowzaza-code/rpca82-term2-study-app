import type { SubjectData, SubjectGroup, SubjectId } from '../types/study';

export interface SubjectCatalogMeta {
  id: SubjectId;
  name: string;
  shortName: string;
  group: SubjectGroup;
  description: string;
  accentColor: string;
  icon: string;
  readingTimeMinutes: number;
  provisionIds: string[];
  flashcardIds: string[];
  questionCount: number;
  po82Count: number;
  hotTopicPreviews: Array<{ id: string; title: string }>;
  hasStatutes: boolean;
  hasRealDikas: boolean;
}

export const SUBJECT_CATALOG: SubjectCatalogMeta[] = [
  {
    "id": "crim-proc-2",
    "name": "กฎหมายวิธีพิจารณาความอาญา 2 (ชั้นศาล)",
    "shortName": "วิ.อาญา 2",
    "group": "law",
    "description": "การฟ้องคดีอาญาและสิทธินำคดีอาญามาฟ้องระงับ (ม.28-39) คดีแพ่งเกี่ยวเนื่องคดีอาญา (ม.40-51) การไต่สวนมูลฟ้อง (ม.161-171) การพิจารณาคดีอาญาในศาลชั้นต้น (ม.172-181) การทำคำพิพากษาและคำสั่ง (ม.182-192) และอุทธรณ์-ฎีกา (ม.193-245)",
    "accentColor": "indigo",
    "icon": "ScrollText",
    "readingTimeMinutes": 8,
    "provisionIds": [
      "cp2-p1",
      "cp2-p2",
      "cp2-p3",
      "cp2-p4",
      "cp2-p5",
      "cp2-p6",
      "cp2-p7",
      "cp2-p8",
      "cp2-p9",
      "cp2-p10",
      "cp2-p11",
      "cp2-p12"
    ],
    "flashcardIds": [
      "cp2-fc1",
      "cp2-fc2",
      "cp2-fc3",
      "cp2-fc4",
      "cp2-fc5",
      "cp2-fc6",
      "cp2-fc7",
      "cp2-fc8",
      "cp2-fc9",
      "cp2-fc10",
      "cp2-po82-fc1",
      "cp2-po82-fc2",
      "cp2-po82-fc3"
    ],
    "questionCount": 12,
    "po82Count": 4,
    "hotTopicPreviews": [
      {
        "id": "cp2-po82-ht1",
        "title": "ข้อ 4 (วิ.แขวง): คำนวณ 48 ชั่วโมง ผัดฟ้อง 6 วัน × (3+2) และขออนุญาตฟ้อง ม.9"
      },
      {
        "id": "cp2-po82-ht2",
        "title": "ข้อ 1 (ฟ้องคดี & แพ่งเกี่ยวเนื่อง): ม.29 อุทลุม, ม.36–39 เลิกกัน, ม.43 vs ม.44/1"
      }
    ],
    "hasStatutes": true,
    "hasRealDikas": false
  },
  {
    "id": "special-crim",
    "name": "กฎหมายที่มีโทษทางอาญาในสถานการณ์ปัจจุบัน",
    "shortName": "พ.ร.บ.มีโทษทางอาญา",
    "group": "law",
    "description": "พ.ร.บ.สถานบริการ & พ.ร.บ.ควบคุมเครื่องดื่มแอลกอฮอล์ (ฉบับที่ 2 พ.ศ. 2568), พ.ร.ก.กู้ยืมเงินที่เป็นการฉ้อโกงประชาชน, พ.ร.บ.ห้ามเรียกดอกเบี้ยเกินอัตรา & พ.ร.บ.การทวงถามหนี้, ประมวลกฎหมายยาเสพติด, พ.ร.บ.คุ้มครองผู้บริโภค, พ.ร.บ.ศุลกากร, พ.ร.บ.คนเข้าเมือง และ พ.ร.บ.การพนัน",
    "accentColor": "rose",
    "icon": "BookOpen",
    "readingTimeMinutes": 12,
    "provisionIds": [
      "sc-p1",
      "sc-p2",
      "sc-p3",
      "sc-p4",
      "sc-p5",
      "sc-p6",
      "sc-p7",
      "sc-p8",
      "sc-p9",
      "sc-p10",
      "sc-p11"
    ],
    "flashcardIds": [
      "sc-fc1",
      "sc-fc2",
      "sc-fc3",
      "sc-fc4",
      "sc-fc5",
      "sc-fc6",
      "sc-fc7",
      "sc-fc8",
      "sc-fc9",
      "sc-fc10",
      "sc-po82-fc1",
      "sc-po82-fc2",
      "sc-po82-fc3",
      "sc-drv-fc1"
    ],
    "questionCount": 10,
    "po82Count": 6,
    "hotTopicPreviews": [
      {
        "id": "sc-po82-ht1",
        "title": "กฎหมายสถานบริการ คสช. 22/2558 และ พ.ร.บ.แอลกอฮอล์ ฉบับที่ 2 พ.ศ. 2568-2569"
      },
      {
        "id": "sc-po82-ht2",
        "title": "ดอกเบี้ยเกินอัตรา 15% ต่อปี (พ.ร.บ. 2560) และ พ.ร.บ.การทวงถามหนี้ พ.ศ. 2558"
      }
    ],
    "hasStatutes": true,
    "hasRealDikas": false
  },
  {
    "id": "torts",
    "name": "กฎหมายลักษณะละเมิด จัดการงานนอกสั่ง ลาภมิควรได้",
    "shortName": "ละเมิดฯ (นิติศาสตร์)",
    "group": "law",
    "description": "หลักความรับผิดเพื่อละเมิดตาม ป.พ.พ. มาตรา 420 ความแตกต่างระหว่างละเมิดกับอาญาและสัญญา การร่วมกันทำละเมิด (ม.432) ความรับผิดเพื่อการละเมิดของบุคคลอื่น (ม.425, 427, 429, 430) และความรับผิดของนิติบุคคล (ม.70, 76)",
    "accentColor": "amber",
    "icon": "Scale",
    "readingTimeMinutes": 7,
    "provisionIds": [
      "torts-p1",
      "torts-p2",
      "torts-p3",
      "torts-p4",
      "torts-p5",
      "torts-p6",
      "torts-p7",
      "torts-p8",
      "torts-p9",
      "torts-p10",
      "torts-p11",
      "torts-p12",
      "torts-p13",
      "torts-p14"
    ],
    "flashcardIds": [
      "torts-fc1",
      "torts-fc2",
      "torts-fc3",
      "torts-fc4",
      "torts-fc5",
      "torts-fc6",
      "torts-fc7",
      "torts-fc8",
      "torts-fc9",
      "torts-fc10",
      "torts-po82-fc1",
      "torts-po82-fc2",
      "torts-po82-fc3"
    ],
    "questionCount": 8,
    "po82Count": 4,
    "hotTopicPreviews": [
      {
        "id": "torts-po82-ht1",
        "title": "อัตนัยข้อ 1 (อ.บุตรีฯ): ม.420 + ม.421 ใช้สิทธิแกล้ง + ม.422 ฝ่าฝืนกฎหมาย"
      },
      {
        "id": "torts-po82-ht2",
        "title": "อัตนัยข้อ 2 (อ.วาชิณีฯ): ร่วมทำละเมิด ม.432 (4 รูปแบบ + ถอนตัว + ความสัมพันธ์ผล)"
      }
    ],
    "hasStatutes": true,
    "hasRealDikas": false
  },
  {
    "id": "nobor",
    "name": "นอบอ : ค่าสินไหมทดแทนและนิรโทษกรรม (ป.พ.พ. ม.438-452)",
    "shortName": "นอบอ (ค่าสินไหมฯ/นิรโทษฯ)",
    "group": "law",
    "description": "หลักเกณฑ์การกำหนดค่าสินไหมทดแทนเพื่อละเมิด (ม.438-448) ดอกเบี้ยผิดนัด อายุความละเมิด และเหตุนิรโทษกรรม 7 ส่วน (ม.449-452) แยกเฉพาะจากรายวิชาละเมิดหลัก",
    "accentColor": "emerald",
    "icon": "Shield",
    "readingTimeMinutes": 7,
    "provisionIds": [
      "nobor-p1",
      "nobor-p2",
      "nobor-p3",
      "nobor-p4",
      "nobor-p5",
      "nobor-p6",
      "nobor-p7",
      "nobor-p8",
      "nobor-p9"
    ],
    "flashcardIds": [
      "nobor-fc1",
      "nobor-fc2",
      "nobor-fc3",
      "nobor-fc4",
      "nobor-fc5",
      "nobor-fc6",
      "nobor-fc7",
      "nobor-fc8",
      "nobor-fc9",
      "nobor-fc10",
      "nobor-po82-fc1",
      "nobor-po82-fc2",
      "nobor-po82-fc3"
    ],
    "questionCount": 9,
    "po82Count": 4,
    "hotTopicPreviews": [
      {
        "id": "nobor-po82-ht1",
        "title": "ม.438 วรรคสอง + ม.443 พ่วงข้อสอบละเมิด (อ.วาชิณีฯ): คืนทรัพย์และค่าปลงศพ/ขาดไร้อุปการะ"
      },
      {
        "id": "nobor-po82-ht2",
        "title": "ม.444–446 ค่าสินไหมทดแทนกรณีบาดเจ็บ สิทธิสงวนแก้คำพิพากษา 2 ปี และค่าเสียหายทางจิตใจ"
      }
    ],
    "hasStatutes": true,
    "hasRealDikas": false
  },
  {
    "id": "crim-invest",
    "name": "การสอบสวนคดีอาญาเบื้องต้น",
    "shortName": "สอบสวนคดีอาญา",
    "group": "law",
    "description": "อำนาจหน้าที่และจรรยาบรรณพนักงานสอบสวน (คำสั่ง ตร. 419/2556 & 732/2566), การรับแจ้งความ/บันทึกประจำวัน, การสอบปากคำตาม ป.วิ.อ. ม.133-134/4, หมายเรียก (ม.52-53), หมายจับ (ม.57-68), หมายค้น (ม.69, 92-104) และการตรวจสถานที่เกิดเหตุ/แผนที่/ภาพถ่าย",
    "accentColor": "blue",
    "icon": "Search",
    "readingTimeMinutes": 14,
    "provisionIds": [
      "ci-p1",
      "ci-p2",
      "ci-p3",
      "ci-p4",
      "ci-p5",
      "ci-p6",
      "ci-p7",
      "ci-p8",
      "ci-p9",
      "ci-p10"
    ],
    "flashcardIds": [
      "ci-fc1",
      "ci-fc2",
      "ci-fc3",
      "ci-fc4",
      "ci-fc5",
      "ci-fc6",
      "ci-fc7",
      "ci-fc8",
      "ci-fc9",
      "ci-fc10",
      "ci-po82-fc1",
      "ci-po82-fc2",
      "ci-po82-fc3",
      "ci-drv-fc1"
    ],
    "questionCount": 9,
    "po82Count": 6,
    "hotTopicPreviews": [
      {
        "id": "ci-ht-1",
        "title": "เขตอำนาจสอบสวน ม.18-20, คำร้องทุกข์ ม.121 และหลัก ม.120 อัยการฟ้องไม่ได้"
      },
      {
        "id": "ci-ht-2",
        "title": "หมายเรียก-หมายจับ-หมายค้น: เหตุ ม.66/69, ยศผู้ขอ, ค้นไม่มีหมาย และแบบพิมพ์สีขาว"
      }
    ],
    "hasStatutes": true,
    "hasRealDikas": false
  },
  {
    "id": "traffic-2",
    "name": "การบังคับใช้กฎหมายจราจร (Traffic Law Enforcement)",
    "shortName": "จราจร 2",
    "group": "law",
    "description": "ทฤษฎีการลงโทษและการบังคับใช้กฎหมายจราจร นิยามและอำนาจหน้าที่ตาม พ.ร.บ.จราจรทางบก พ.ศ. 2522 (ฉบับที่ 13 พ.ศ. 2565), พ.ร.บ.รถยนต์, พ.ร.บ.ขนส่งทางบก, พ.ร.บ.ทางหลวง, การตรวจวัดควันดำ/เสียงดัง, กระบวนการออกข้อบังคับ และข้อสอบจริงชุดที่ 1 และ 2",
    "accentColor": "orange",
    "icon": "TrafficCone",
    "readingTimeMinutes": 15,
    "provisionIds": [
      "tr2-p1",
      "tr2-p2",
      "tr2-p3",
      "tr2-p4",
      "tr2-p5",
      "tr2-p6",
      "tr2-p7",
      "tr2-p8",
      "tr2-p9"
    ],
    "flashcardIds": [
      "tr2-fc1",
      "tr2-fc2",
      "tr2-fc3",
      "tr2-fc4",
      "tr2-fc5",
      "tr2-fc6",
      "tr2-fc7",
      "tr2-fc8",
      "tr2-fc9",
      "tr2-fc10",
      "tr2-po82-fc1",
      "tr2-po82-fc2",
      "tr2-po82-fc3"
    ],
    "questionCount": 15,
    "po82Count": 6,
    "hotTopicPreviews": [
      {
        "id": "tr2-ht-1",
        "title": "ทฤษฎีการบังคับใช้กฎหมาย: Deterrence, Mala prohibita, 3E, สื่อสาร 6 ระดับ & เทศกาลบ้านเมือง"
      },
      {
        "id": "tr2-ht-2",
        "title": "นิยาม ม.4, หยุด-จอด ม.54-59 (ล็อกล้อ/ขาว-แดง), แซง, บรรทุก และลากจูง"
      }
    ],
    "hasStatutes": true,
    "hasRealDikas": false
  },
  {
    "id": "cybercrime",
    "name": "อาชญากรรมทางเทคโนโลยีและกฎหมายคอมพิวเตอร์",
    "shortName": "กม.คอมพิวเตอร์/ไซเบอร์",
    "group": "law",
    "description": "พ.ร.บ.ว่าด้วยการกระทำความผิดเกี่ยวกับคอมพิวเตอร์ พ.ศ. 2550 และ (ฉบับที่ 2) พ.ศ. 2560, พ.ร.ก.มาตรการป้องกันและปราบปรามอาชญากรรมทางเทคโนโลยี พ.ศ. 2566, การประสานข้อมูลผู้ให้บริการ (Meta/TikTok/Binance) และหลักการสืบสวนเบื้องต้น",
    "accentColor": "violet",
    "icon": "Laptop",
    "readingTimeMinutes": 12,
    "provisionIds": [
      "cc-p1",
      "cc-p2",
      "cc-p3",
      "cc-p4",
      "cc-p5",
      "cc-p6",
      "cc-p7",
      "cc-p8",
      "cc-p9",
      "cc-p10"
    ],
    "flashcardIds": [
      "cc-fc1",
      "cc-fc2",
      "cc-fc3",
      "cc-fc4",
      "cc-fc5",
      "cc-fc6",
      "cc-fc7",
      "cc-fc8",
      "cc-fc9",
      "cc-fc10",
      "cc-po82-fc1",
      "cc-po82-fc2",
      "cc-po82-fc3"
    ],
    "questionCount": 8,
    "po82Count": 6,
    "hotTopicPreviews": [
      {
        "id": "cc-po82-ht1",
        "title": "บทนิยาม ม.3 และความผิดต่อระบบ/ข้อมูล (ม.5, 7, 9, 10) + ฎีกาหลัก"
      },
      {
        "id": "cc-po82-ht2",
        "title": "ม.14(1)-(5), ม.16 และตุ๊กตา Phishing + Account Takeover"
      }
    ],
    "hasStatutes": true,
    "hasRealDikas": false
  },
  {
    "id": "crim-records",
    "name": "ทะเบียนประวัติอาชญากรและสืบจากภาพ",
    "shortName": "ทะเบียนประวัติฯ",
    "group": "theory",
    "description": "การดำเนินการเกี่ยวกับหมายจับและตำหนิรูปพรรณ การออกและถอนประกาศสืบจับในระบบ CRIMES งานบุคคลพ้นโทษ (วท.16-ต.330 / Watch List) หลักการสอบปากคำ และเทคนิคสืบจากภาพและสเก็ตช์ภาพคนร้าย",
    "accentColor": "cyan",
    "icon": "Fingerprint",
    "readingTimeMinutes": 14,
    "provisionIds": [
      "cr-p1",
      "cr-p2",
      "cr-p3",
      "cr-p4",
      "cr-p5",
      "cr-p6"
    ],
    "flashcardIds": [
      "cr-fc1",
      "cr-fc2",
      "cr-fc3",
      "cr-fc4",
      "cr-fc5",
      "cr-fc6",
      "cr-fc7",
      "cr-fc8",
      "cr-fc9",
      "cr-fc10",
      "cr-fc11",
      "cr-fc12",
      "cr-fc13"
    ],
    "questionCount": 10,
    "po82Count": 5,
    "hotTopicPreviews": [
      {
        "id": "cr-po82-t1",
        "title": "ระเบียบพิมพ์ลายนิ้วมือ พ.ศ. 2566 ระบบ AFIS 5 และชนิดลายนิ้วมือ"
      },
      {
        "id": "cr-po82-t2",
        "title": "ขั้นตอนการประกาศสืบจับ การถอนหมายจับ และเกณฑ์ 1 ม.ค. 2554"
      }
    ],
    "hasStatutes": false,
    "hasRealDikas": true
  },
  {
    "id": "legal-history",
    "name": "ประวัติศาสตร์กฎหมายไทย",
    "shortName": "ประวัติศาสตร์ กม.",
    "group": "theory",
    "description": "วิวัฒนาการของระบบกฎหมายหลักของโลก (Civil Law vs Common Law, ฮัมมูราบี, โรมัน, อังกฤษ) สู่ประวัติศาสตร์กฎหมายไทยยุคก่อนสุโขทัย สุโขทัย อยุธยา รัตนโกสินทร์ตอนต้น (กฎหมายตราสามดวง) การปฏิรูปศาลและการจัดทำประมวลกฎหมายสมัย ร.4-ร.5",
    "accentColor": "amber",
    "icon": "Landmark",
    "readingTimeMinutes": 15,
    "provisionIds": [
      "lh-p1",
      "lh-p2",
      "lh-p3",
      "lh-p4",
      "lh-p5",
      "lh-p6"
    ],
    "flashcardIds": [
      "lh-fc1",
      "lh-fc2",
      "lh-fc3",
      "lh-fc4",
      "lh-fc5",
      "lh-fc6",
      "lh-fc7",
      "lh-fc8",
      "lh-fc9",
      "lh-fc10",
      "lh-fc11",
      "lh-fc12",
      "lh-fc13"
    ],
    "questionCount": 11,
    "po82Count": 5,
    "hotTopicPreviews": [
      {
        "id": "lh-po82-t1",
        "title": "สำนักคิดทางนิติศาสตร์ (Volksgeist vs Positivism) และทฤษฎีกฎหมาย 3 ชั้น"
      },
      {
        "id": "lh-po82-t2",
        "title": "กฎหมาย 12 โต๊ะของโรมัน ระบบลูกขุน และการเปรียบเทียบ Civil Law vs Common Law"
      }
    ],
    "hasStatutes": false,
    "hasRealDikas": false
  },
  {
    "id": "psychology",
    "name": "จิตวิทยาและการสื่อสารในงานตำรวจ",
    "shortName": "จิตวิทยาฯ",
    "group": "theory",
    "description": "ความจำพยานและเทคนิคชี้ตัวผู้ต้องหา การจัดการอารมณ์และความเครียด การสื่อสารและการเจรจาในภาวะวิกฤต การจัดการความขัดแย้ง (Verbal Judo / Fogging / I-Message) จิตวิทยาบริการ (Mastrofski & HEARD) และจิตวิทยาผู้เสียหาย (Trauma-Informed)",
    "accentColor": "violet",
    "icon": "Brain",
    "readingTimeMinutes": 15,
    "provisionIds": [
      "psy-p1",
      "psy-p2",
      "psy-p3",
      "psy-p4",
      "psy-p5",
      "psy-p6",
      "psy-p7"
    ],
    "flashcardIds": [
      "psy-fc1",
      "psy-fc2",
      "psy-fc3",
      "psy-fc4",
      "psy-fc5",
      "psy-fc6",
      "psy-fc7",
      "psy-fc8",
      "psy-fc9",
      "psy-fc10",
      "psy-fc11",
      "psy-fc12",
      "psy-fc13"
    ],
    "questionCount": 12,
    "po82Count": 5,
    "hotTopicPreviews": [
      {
        "id": "psy-po82-t1",
        "title": "การปฏิบัติกับผู้มีความผิดปกติทางจิต 5 กลุ่มในสถานการณ์จริงของตำรวจ"
      },
      {
        "id": "psy-po82-t2",
        "title": "หลักสื่อสาร 5 ประการ, Verbal Judo 5 ขั้น, Kross (2014) และ Perception Checking"
      }
    ],
    "hasStatutes": false,
    "hasRealDikas": false
  },
  {
    "id": "sufficiency-econ",
    "name": "เศรษฐกิจพอเพียง การคลัง งบประมาณ และสวัสดิการ ตร.",
    "shortName": "เศรษฐกิจพอเพียง/งบฯ",
    "group": "theory",
    "description": "ปรัชญาเศรษฐกิจพอเพียงและทฤษฎีใหม่ 30:30:30:10 นโยบายการเงิน ธปท. และ Impossible Trinity การคลัง งบประมาณ ตร. (พ.ร.บ.วิธีการงบประมาณ 2561) การบริหารงานพัสดุ (พ.ร.บ.จัดซื้อจัดจ้างฯ พ.ศ. 2560 ม.8, 56) และสวัสดิการ กบข.-รักษาพยาบาล สตช.",
    "accentColor": "emerald",
    "icon": "Scale",
    "readingTimeMinutes": 15,
    "provisionIds": [
      "se-p1",
      "se-p2",
      "se-p3",
      "se-p4",
      "se-p5",
      "se-p6"
    ],
    "flashcardIds": [
      "se-fc1",
      "se-fc2",
      "se-fc3",
      "se-fc4",
      "se-fc5",
      "se-fc6",
      "se-fc7",
      "se-fc8",
      "se-fc9",
      "se-fc10",
      "se-fc11",
      "se-fc12",
      "se-fc13"
    ],
    "questionCount": 11,
    "po82Count": 5,
    "hotTopicPreviews": [
      {
        "id": "se-po82-t1",
        "title": "GDP (แจกเงินไม่เพิ่ม GDP), CPI vs GDP Deflator, นโยบายการเงิน-การคลัง และ 4R ภาษี"
      },
      {
        "id": "se-po82-t2",
        "title": "ระบบงบประมาณ ตร. (SPBB) การถัวจ่าย เงินเหลือจ่าย และงบพับ ม.43"
      }
    ],
    "hasStatutes": true,
    "hasRealDikas": false
  }
];

export const MUST_MEMORIZE_COUNT = 32;

export const LAW_CATALOG: SubjectCatalogMeta[] = SUBJECT_CATALOG.filter((s) => s.group === 'law');
export const THEORY_CATALOG: SubjectCatalogMeta[] = SUBJECT_CATALOG.filter((s) => s.group === 'theory');

const subjectCache = new Map<SubjectId, SubjectData>();
let allSubjectsPromise: Promise<SubjectData[]> | null = null;

export async function loadSubjectById(id: SubjectId): Promise<SubjectData> {
  const cached = subjectCache.get(id);
  if (cached) return cached;
  let data: SubjectData;
  switch (id) {
    case 'crim-proc-2': data = (await import('./subjects/crimProc2')).crimProc2Subject; break;
    case 'special-crim': data = (await import('./subjects/specialCrim')).specialCrimSubject; break;
    case 'torts': data = (await import('./subjects/torts')).tortsSubject; break;
    case 'nobor': data = (await import('./subjects/nobor')).noborSubject; break;
    case 'crim-invest': data = (await import('./subjects/crimInvest')).crimInvestSubject; break;
    case 'traffic-2': data = (await import('./subjects/traffic2')).traffic2Subject; break;
    case 'cybercrime': data = (await import('./subjects/cybercrime')).cybercrimeSubject; break;
    case 'crim-records': data = (await import('./subjects/crimRecords')).crimRecordsSubject; break;
    case 'legal-history': data = (await import('./subjects/legalHistory')).legalHistorySubject; break;
    case 'psychology': data = (await import('./subjects/psychology')).psychologySubject; break;
    case 'sufficiency-econ': data = (await import('./subjects/sufficiencyEcon')).sufficiencyEconSubject; break;
  }
  subjectCache.set(id, data);
  return data;
}

export async function loadAllSubjects(): Promise<SubjectData[]> {
  if (!allSubjectsPromise) {
    allSubjectsPromise = Promise.all(SUBJECT_CATALOG.map((item) => loadSubjectById(item.id)));
  }
  return allSubjectsPromise;
}
