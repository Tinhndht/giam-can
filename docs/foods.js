/* Cơ sở dữ liệu món ăn Việt Nam (giá trị gần đúng, tổng hợp từ Bảng thành phần thực phẩm Việt Nam, USDA và công thức nấu phổ biến).
   Mỗi dòng: [tên, nhóm, đơn vị, gam mỗi đơn vị, kcal, đạm, tinh bột, béo] — kcal và gam chất tính cho 1 đơn vị. */
"use strict";
const FOOD_CATS = [
  ["com","Cơm, xôi, cháo"],["bun","Bún, phở, mì"],["sang","Bánh & ăn sáng"],["man","Món mặn"],
  ["rau","Rau, canh, củ"],["qua","Trái cây"],["uong","Đồ uống, sữa"],["vat","Ăn vặt, tráng miệng"],["nl","Nguyên liệu (100 g)"]
];
const FOOD_ROWS = [
  // Cơm, xôi, cháo
  ["Cơm trắng","com","bát",150,195,4,43,0.5],["Cơm gạo lứt","com","bát",150,170,4,35,1.4],
  ["Cơm tấm sườn bì chả","com","đĩa",450,720,32,85,27],["Cơm rang dưa bò","com","đĩa",350,650,25,80,25],
  ["Cơm rang trứng","com","đĩa",300,520,14,75,18],["Cơm gà xối mỡ","com","đĩa",400,750,35,80,32],
  ["Cơm chiên dương châu","com","đĩa",350,600,18,82,22],["Cơm văn phòng (cơm, thịt, rau)","com","suất",450,650,28,85,20],
  ["Xôi xéo","com","gói",200,420,10,70,11],["Xôi gà","com","gói",250,500,20,75,13],["Xôi lạc","com","gói",200,450,12,72,13],
  ["Xôi trắng","com","gói",150,300,6,64,1],["Xôi ngô","com","gói",200,380,8,70,7],
  ["Cháo trắng","com","bát",300,140,3,31,0.3],["Cháo gà","com","bát",400,300,18,38,8],["Cháo sườn","com","bát",400,320,15,40,10],
  ["Cháo lòng","com","bát",400,380,20,38,16],["Cháo yến mạch nấu nước","com","bát",250,150,5,27,2.5],["Cháo thịt bằm","com","bát",350,250,12,35,7],
  // Bún, phở, mì
  ["Phở bò","bun","bát",500,430,25,55,11],["Phở gà","bun","bát",500,400,25,55,8],["Phở cuốn","bun","đĩa (5 cuốn)",250,350,18,45,10],
  ["Bún bò Huế","bun","bát",550,480,28,55,16],["Bún chả","bun","suất",450,550,25,60,22],["Bún riêu cua","bun","bát",500,420,20,55,13],
  ["Bún thịt nướng","bun","bát",400,480,22,60,16],["Bún cá","bun","bát",500,380,22,55,7],["Bún đậu mắm tôm","bun","suất",400,650,25,65,32],
  ["Bún ốc","bun","bát",500,350,15,55,7],["Bún mọc","bun","bát",500,400,20,55,11],["Bún bò Nam Bộ","bun","bát",400,500,25,58,18],
  ["Hủ tiếu Nam Vang","bun","bát",500,450,22,60,13],["Mì Quảng","bun","bát",450,480,25,60,15],["Miến gà","bun","bát",450,380,20,55,8],
  ["Miến lươn","bun","bát",450,420,20,55,13],["Mì tôm (1 gói)","bun","gói",75,350,7,47,15],["Mì xào bò","bun","đĩa",350,600,25,70,24],
  ["Mì vằn thắn","bun","bát",450,420,20,55,13],["Cao lầu","bun","bát",400,500,25,65,15],["Bánh canh cua","bun","bát",500,450,20,60,13],
  ["Bánh đa cua","bun","bát",500,400,18,58,10],
  // Bánh & ăn sáng
  ["Bánh mì không","sang","ổ",80,200,6.3,42,0.6],["Bánh mì thịt","sang","ổ",200,450,18,50,19],["Bánh mì trứng","sang","ổ",150,350,14,44,12],
  ["Bánh mì pate","sang","ổ",130,360,11,46,14],["Bánh mì chảo","sang","suất",300,600,25,50,33],["Bánh cuốn","sang","đĩa",300,380,14,60,9],
  ["Bánh bao nhân thịt","sang","cái",150,330,12,48,10],["Bánh chưng","sang","miếng (1/4 cái)",150,330,10,50,10],["Bánh giò","sang","cái",200,300,9,40,11],
  ["Bánh xèo","sang","cái",200,400,12,35,23],["Bánh khọt","sang","đĩa (5 cái)",150,330,9,35,17],["Bánh tráng trộn","sang","bịch",150,380,8,50,16],
  ["Gỏi cuốn","sang","cuốn",80,90,6,13,1.5],["Bánh bột lọc","sang","đĩa (5 cái)",150,280,8,50,5],["Bánh đúc nóng","sang","bát",250,250,6,45,5],
  ["Bánh căn","sang","đĩa (5 cái)",200,300,12,45,8],["Yến mạch cán (khô)","sang","phần 40 g",40,150,5,27,2.6],["Ngũ cốc ăn sáng","sang","bát 40 g",40,150,3,33,1],
  ["Bánh quy","sang","cái",10,48,0.6,7,2],["Bánh mì sandwich","sang","lát",30,80,2.7,15,1],
  // Món mặn
  ["Thịt kho tàu (kèm trứng)","man","phần",150,380,22,8,29],["Thịt ba chỉ luộc","man","100 g",100,260,16,0,22],["Thịt lợn nạc luộc","man","100 g",100,140,20,0,7],
  ["Sườn xào chua ngọt","man","phần",150,380,20,15,26],["Thịt rang cháy cạnh","man","phần",120,340,18,6,27],["Thịt nướng","man","100 g",100,250,22,5,16],
  ["Gà luộc (cả da)","man","100 g",100,200,25,0,11],["Ức gà luộc","man","100 g",100,165,31,0,3.6],["Gà rán","man","miếng",120,330,24,12,21],
  ["Gà kho gừng","man","phần",150,300,28,6,18],["Bò xào rau cải","man","phần",200,250,20,8,15],["Bò lúc lắc","man","phần",200,420,32,10,28],
  ["Bò kho","man","bát",300,400,30,15,24],["Cá kho tộ","man","khúc",120,220,22,6,12],["Cá rán","man","khúc",120,260,24,2,17],
  ["Cá hấp","man","khúc",150,160,30,1,4],["Cá hồi áp chảo","man","miếng",150,310,30,0,20],["Tôm rang","man","phần",120,180,24,4,7],
  ["Tôm luộc","man","100 g",100,99,21,0,1],["Mực xào","man","phần",200,220,25,10,9],["Trứng luộc","man","quả",50,78,6.3,0.6,5.3],
  ["Trứng rán/ốp","man","quả",50,110,6.3,0.4,9],["Trứng đúc thịt","man","phần",120,260,18,3,20],["Trứng chiên cà chua","man","phần",150,200,12,6,14],
  ["Đậu phụ rán","man","bìa",100,190,12,2,15],["Đậu sốt cà chua","man","phần",200,230,14,10,15],["Đậu phụ luộc","man","bìa",100,95,11,1,5],
  ["Giò lụa","man","lát",30,55,6,1,3],["Nem rán (chả giò)","man","cái",40,110,4,8,7],["Chả cá","man","miếng",50,110,8,5,6],
  ["Lạp xưởng","man","cái",40,230,8,6,19],["Xúc xích","man","cái",40,110,5,3,9],["Lẩu (1 người)","man","suất",600,550,40,30,30],
  // Rau, canh, củ
  ["Canh rau muống","rau","bát",250,35,3,5,0.5],["Canh chua cá","rau","bát",300,120,12,10,3],["Canh bí đỏ thịt","rau","bát",300,110,7,12,3.5],
  ["Canh cải nấu thịt","rau","bát",300,90,8,4,4],["Canh rau ngót thịt băm","rau","bát",300,90,8,5,4],["Canh cua rau đay","rau","bát",300,100,8,6,4],
  ["Rau muống xào tỏi","rau","đĩa",200,140,5,8,10],["Rau luộc các loại","rau","đĩa",200,50,4,8,0.5],["Rau cải xào","rau","đĩa",200,120,4,8,8],
  ["Su su xào","rau","đĩa",200,110,2,10,7],["Salad rau trộn dầu giấm","rau","đĩa",200,120,2,8,9],["Nộm (gỏi) đu đủ","rau","đĩa",200,180,8,25,5],
  ["Dưa chuột","rau","quả",150,24,1,5,0.2],["Cà chua","rau","quả",100,20,1,4,0.2],["Khoai lang luộc","rau","củ",150,130,2.4,30,0.2],
  ["Khoai tây luộc","rau","củ",150,115,3,26,0.2],["Ngô luộc","rau","bắp",200,180,6,38,2.5],["Dưa muối","rau","đĩa nhỏ",50,10,0.5,2,0],
  ["Rau sống","rau","đĩa",100,20,1.5,3,0.2],
  // Trái cây
  ["Chuối","qua","quả",100,89,1.1,23,0.3],["Táo","qua","quả",180,94,0.5,25,0.3],["Cam","qua","quả",150,70,1.4,18,0.2],
  ["Ổi","qua","quả",150,75,3.8,16,1],["Xoài chín","qua","quả (phần ăn)",200,120,1.6,30,0.8],["Dưa hấu","qua","miếng",300,90,1.8,23,0.5],
  ["Thanh long","qua","quả (phần ăn)",300,180,3.6,39,1.2],["Đu đủ","qua","miếng",200,86,1,22,0.5],["Bưởi","qua","3 múi",150,57,1.2,14,0.2],
  ["Nho","qua","chùm nhỏ",100,69,0.7,18,0.2],["Dứa","qua","miếng",150,75,0.8,20,0.2],["Vải","qua","10 quả",100,66,0.8,17,0.4],
  ["Nhãn","qua","10 quả",100,60,1.3,15,0.1],["Sầu riêng","qua","múi",100,147,1.5,27,5.3],["Mít","qua","5 múi",100,95,1.7,23,0.6],
  ["Bơ","qua","nửa quả",100,160,2,9,15],["Quýt","qua","quả",100,53,0.8,13,0.3],["Lê","qua","quả",200,114,0.7,30,0.3],
  ["Dâu tây","qua","10 quả",120,38,0.8,9,0.4],["Chôm chôm","qua","10 quả",100,82,0.7,21,0.2],["Măng cụt","qua","3 quả",100,73,0.4,18,0.6],
  ["Kiwi","qua","quả",75,46,0.8,11,0.4],["Hồng xiêm (sapoche)","qua","quả",100,83,0.4,20,1.1],
  // Đồ uống, sữa
  ["Cà phê đen không đường","uong","cốc",200,5,0.3,0,0],["Cà phê đen có đường","uong","cốc",200,45,0.3,10,0],["Cà phê sữa đá","uong","cốc",200,150,2.5,24,4.5],
  ["Bạc xỉu","uong","cốc",250,200,4,30,7],["Trà sữa trân châu","uong","cốc size M",500,400,3,70,12],["Trà chanh","uong","cốc",300,100,0,25,0],
  ["Trà đá / trà không đường","uong","cốc",250,0,0,0,0],["Nước mía","uong","cốc",300,200,0,50,0],["Sinh tố bơ","uong","cốc",350,350,4,45,18],
  ["Nước cam vắt","uong","cốc",250,110,1.7,26,0.5],["Sữa tươi không đường","uong","hộp 180 ml",180,112,5.8,8.6,5.9],["Sữa tươi có đường","uong","hộp 180 ml",180,140,5.4,18,5.6],
  ["Sữa chua không đường","uong","hũ",100,61,3.5,4.7,3.3],["Sữa chua có đường","uong","hũ",100,100,3.3,16,2.8],["Sữa đậu nành","uong","cốc",250,130,7,15,4.5],
  ["Sữa hạt không đường","uong","hộp",180,60,1.5,3,4.5],["Bia","uong","lon",330,145,1.5,11,0],["Nước ngọt có ga","uong","lon",330,140,0,35,0],
  ["Rượu vang","uong","ly",150,125,0,4,0],["Nước dừa","uong","quả",300,57,2,11,0.6],["Whey protein","uong","muỗng",30,120,24,3,1.5],
  // Ăn vặt, tráng miệng
  ["Chè đậu xanh","vat","cốc",250,250,7,50,2],["Chè thập cẩm","vat","cốc",300,350,6,65,7],["Bánh flan","vat","cái",100,130,4,20,4],
  ["Kem","vat","que/viên",70,140,2.5,17,7],["Bánh bông lan","vat","miếng",50,180,3,25,8],["Lạc rang","vat","nắm 30 g",30,170,7.8,4.8,14.7],
  ["Hạt điều","vat","nắm 30 g",30,165,5.5,9,13],["Hạt hướng dương","vat","nắm 30 g",30,175,6,6,15],["Snack khoai tây","vat","gói nhỏ",30,160,2,15,10],
  ["Bắp rang bơ","vat","túi vừa",60,300,4,35,17],["Sô cô la","vat","thanh nhỏ",40,215,3,24,12],["Bánh tráng nướng","vat","cái",100,280,8,30,14],
  ["Chuối chiên","vat","cái",80,200,2,30,8],["Khoai lang chiên","vat","phần",150,380,3,45,21],["Pizza","vat","miếng",110,285,12,36,10],
  ["Hamburger","vat","cái",200,500,25,40,25],["Khoai tây chiên","vat","phần vừa",115,365,4,48,17],["Bánh trung thu","vat","1/4 cái",50,200,3,30,8],
  ["Đường","vat","thìa cà phê",5,20,0,5,0],["Dầu ăn","vat","thìa cà phê",5,45,0,0,5],["Nước mắm","vat","thìa canh",15,6,1,0.5,0]
];
/* Nguyên liệu tính theo 100 g (dùng cho thực đơn tự lập). Thịt cá cân sống; cơm, bún, khoai cân chín; yến mạch cân khô. */
const INGR = {
  com:{n:"Cơm trắng",g:"carb",k:130,p:2.7,c:28.2,f:0.3,u:[150,"bát"],min:80,max:300,s:"chín"},
  gao_lut:{n:"Cơm gạo lứt",g:"carb",k:112,p:2.6,c:23.5,f:0.9,u:[150,"bát"],min:80,max:320,s:"chín"},
  khoai_lang:{n:"Khoai lang luộc",g:"carb",k:86,p:1.6,c:20.1,f:0.1,u:[150,"củ vừa"],min:100,max:400},
  khoai_tay:{n:"Khoai tây luộc",g:"carb",k:77,p:2,c:17,f:0.1,u:[150,"củ vừa"],min:100,max:400},
  bun:{n:"Bún tươi",g:"carb",k:110,p:1.7,c:25.7,f:0.1,u:[200,"bát vừa"],min:100,max:350},
  banh_pho:{n:"Bánh phở",g:"carb",k:141,p:3.2,c:32,f:0.2,u:[200,"bát vừa"],min:80,max:300},
  banh_mi:{n:"Bánh mì",g:"carb",k:249,p:7.9,c:52.6,f:0.8,u:[80,"ổ"],min:40,max:160},
  yen_mach:{n:"Yến mạch cán",g:"carb",k:379,p:13.2,c:67.7,f:6.5,u:[40,"gói nhỏ"],min:25,max:90,s:"khô"},
  ngo:{n:"Ngô luộc (hạt)",g:"carb",k:96,p:3.4,c:21,f:1.5,u:[150,"bắp"],min:100,max:350},
  uc_ga:{n:"Ức gà",g:"prot",k:120,p:22.5,c:0,f:2.6,min:60,max:220,s:"sống",m:["luộc","áp chảo","xé phay trộn rau","rim gừng","nướng"]},
  dui_ga:{n:"Đùi gà bỏ da",g:"prot",k:140,p:19.5,c:0,f:6.8,min:60,max:220,s:"sống",m:["luộc","nướng","kho gừng","hấp hành"]},
  lon_nac:{n:"Thịt lợn nạc",g:"prot",k:139,p:19,c:0,f:7,min:60,max:200,s:"sống",m:["luộc","rang ít dầu","kho tiêu","băm hấp"]},
  bo:{n:"Thịt bò nạc",g:"prot",k:118,p:21,c:0,f:3.8,min:60,max:200,s:"sống",m:["xào hành tây","áp chảo","luộc nhúng","nấu canh cà chua"]},
  ca_ro_phi:{n:"Cá rô phi",g:"prot",k:100,p:19.7,c:0,f:2.3,min:80,max:250,s:"sống, bỏ xương",m:["hấp gừng","kho","nướng","nấu canh chua"]},
  ca_basa:{n:"Cá basa phi lê",g:"prot",k:112,p:17,c:0,f:4.5,min:80,max:250,s:"sống",m:["áp chảo","kho","hấp","nấu canh chua"]},
  tom:{n:"Tôm",g:"prot",k:82,p:17.6,c:0.9,f:0.9,min:80,max:250,s:"sống, bóc vỏ",m:["luộc","rang","hấp sả"]},
  muc:{n:"Mực",g:"prot",k:73,p:16.3,c:0,f:0.9,min:80,max:250,s:"sống",m:["xào cần tỏi","hấp gừng","nướng"]},
  trung:{n:"Trứng gà",g:"prot",k:155,p:12.6,c:1.1,f:10.6,u:[50,"quả"],min:50,max:200,egg:1,m:["luộc","đúc cà chua","hấp","ốp ít dầu"]},
  dau_phu:{n:"Đậu phụ",g:"prot",k:95,p:10.9,c:0.7,f:5.4,u:[100,"bìa"],min:100,max:300,m:["sốt cà chua","luộc chấm","rán ít dầu","nấu canh"]},
  sua_chua:{n:"Sữa chua không đường",g:"dairy",k:61,p:3.5,c:4.7,f:3.3,u:[100,"hũ"]},
  sua_tuoi:{n:"Sữa tươi không đường",g:"dairy",k:62,p:3.2,c:4.8,f:3.3,u:[180,"hộp"],ml:1},
  rau_muong:{n:"Rau muống",g:"veg",k:23,p:3.2,c:2.5,f:0.1},cai_ngot:{n:"Cải ngọt / cải xanh",g:"veg",k:18,p:1.7,c:3,f:0.2},
  bap_cai:{n:"Bắp cải",g:"veg",k:29,p:1.8,c:5.3,f:0.1},bong_cai:{n:"Súp lơ xanh",g:"veg",k:34,p:2.8,c:6.6,f:0.4},
  rau_ngot:{n:"Rau ngót",g:"veg",k:35,p:5.3,c:3.4,f:0},bi_xanh:{n:"Bí xanh",g:"veg",k:14,p:0.6,c:2.9,f:0.1},
  muop:{n:"Mướp",g:"veg",k:17,p:0.9,c:3.5,f:0.2},ca_rot:{n:"Cà rốt",g:"veg",k:38,p:1.5,c:8,f:0.2},
  gia_do:{n:"Giá đỗ",g:"veg",k:31,p:3,c:6,f:0.2,raw:1},dua_chuot:{n:"Dưa chuột",g:"veg",k:16,p:0.7,c:3.6,f:0.1,raw:1},
  ca_chua:{n:"Cà chua",g:"veg",k:20,p:0.9,c:4,f:0.2,raw:1},xa_lach:{n:"Xà lách",g:"veg",k:15,p:1.4,c:2.9,f:0.2,raw:1},
  chuoi:{n:"Chuối",g:"fruit",k:89,p:1.1,c:23,f:0.3,u:[100,"quả vừa"]},tao:{n:"Táo",g:"fruit",k:52,p:0.3,c:14,f:0.2,u:[180,"quả"]},
  cam:{n:"Cam",g:"fruit",k:47,p:0.9,c:12,f:0.1,u:[150,"quả"]},oi:{n:"Ổi",g:"fruit",k:50,p:1,c:11,f:0.6,u:[150,"quả"]},
  thanh_long:{n:"Thanh long",g:"fruit",k:60,p:1.2,c:13,f:0},du_du:{n:"Đu đủ",g:"fruit",k:43,p:0.5,c:11,f:0.3},
  dua_hau:{n:"Dưa hấu",g:"fruit",k:30,p:0.6,c:7.6,f:0.2},buoi:{n:"Bưởi",g:"fruit",k:38,p:0.8,c:9.6,f:0.1},
  lac:{n:"Lạc rang",g:"fat",k:567,p:26,c:16,f:49},
  dau_an:{n:"Dầu ăn",g:"oil",k:900,p:0,c:0,f:100,u:[5,"thìa cà phê"]}
};
const INGR_GROUPS = [["carb","Tinh bột"],["prot","Đạm"],["dairy","Sữa"],["veg","Rau"],["fruit","Quả"],["fat","Hạt"]];
const DEFAULT_INGR = ["com","gao_lut","khoai_lang","bun","banh_pho","banh_mi","yen_mach","uc_ga","lon_nac","bo","ca_ro_phi","tom","trung","dau_phu","sua_chua","sua_tuoi","rau_muong","cai_ngot","bap_cai","bong_cai","bi_xanh","dua_chuot","ca_chua","chuoi","tao","oi","thanh_long","lac"];

/* Hoạt động thể chất: MET (Compendium of Physical Activities, gần đúng) */
const ACTIVITIES = {
  di_bo:{n:"Đi bộ nhanh",met:4.3,t:"cardio",how:"Đi nhanh tới mức thở nhanh, vẫn nói được câu ngắn nhưng không hát được."},
  di_bo_cham:{n:"Đi bộ thong thả",met:2.8,t:"cardio",how:"Đi đều, thư giãn."},
  chay:{n:"Chạy bộ chậm",met:8,t:"cardio",how:"Chạy chậm xen đi bộ: 2 phút chạy, 1 phút đi. Mỗi tuần bớt đi bộ, tăng chạy."},
  dap_xe:{n:"Đạp xe",met:6.8,t:"cardio",how:"Đạp đều nhịp vừa phải, có đoạn dốc thì tốt."},
  boi:{n:"Bơi",met:6,t:"cardio",how:"Bơi nhịp vừa, nghỉ 30 giây sau mỗi 50 m nếu cần."},
  yoga:{n:"Yoga / giãn cơ",met:3,t:"cardio",how:"Theo một bài yoga cơ bản, giữ mỗi tư thế 30 giây."},
  nhay_day:{n:"Nhảy dây",met:11,t:"cardio",how:"Nhảy 1 phút, nghỉ 30 giây, lặp lại."},
  hiit:{n:"HIIT",met:8,t:"cardio",how:"40 giây tập mạnh, 20 giây nghỉ; 4–5 động tác, lặp 3–4 vòng."},
  aerobic:{n:"Aerobic / nhảy",met:6.5,t:"cardio",how:"Theo một bài nhảy aerobic 30–45 phút."},
  cau_long:{n:"Cầu lông",met:5.5,t:"cardio",how:"Chơi đánh đôi hoặc đơn."},
  bong_da:{n:"Bóng đá",met:7,t:"cardio",how:"Đá giao hữu."},
  leo_thang:{n:"Leo cầu thang",met:8,t:"cardio",how:"Leo đều, đi xuống chậm để nghỉ."},
  viec_nha:{n:"Làm việc nhà",met:3.3,t:"cardio",how:"Lau nhà, dọn dẹp."},
  tap_nha:{n:"Tập thể lực tại nhà",met:5,t:"str"},
  gym:{n:"Tập tạ ở phòng gym",met:5,t:"str"}
};
const STR_PROGRAMS = {
  tap_nha:{A:["Squat (ngồi xuống đứng lên)","Chống đẩy (tựa gối hoặc tựa bàn nếu chưa làm được)","Lunge lùi, mỗi chân","Cầu mông (nằm nâng hông)","Plank (giây)"],
           B:["Squat sumo","Chống đẩy tựa bàn","Superman (nằm sấp nâng tay chân)","Leo núi tại chỗ (giây)","Plank nghiêng mỗi bên (giây)"]},
  gym:{A:["Squat hoặc đạp đùi (leg press)","Đẩy ngực máy hoặc tạ đơn","Kéo xô (lat pulldown)","Cầu mông với tạ","Plank (giây)"],
       B:["Romanian deadlift tạ đơn","Đẩy vai tạ đơn","Chèo cáp ngồi (seated row)","Lunge đi bộ, mỗi chân","Gập bụng cáp hoặc plank (giây)"]}
};
