import { useMemo, useState } from "react";
import { ArrowLeft, BookOpen, CheckCircle2, ChevronRight, Clock3, Search, X, CircleHelp } from "lucide-react";
import "./GrammarLibrary.css";

type Topic = { title: string; summary: string; detail: string; example?: string; translation?: string };
type LessonSection = { title: string; paragraphs: string[]; bullets?: string[]; table?: { head: string[]; rows: string[][] }; examples?: { en: string; vi: string; note?: string }[] };
type Quiz = { question: string; options: string[]; answer: number; explanation: string };
type Group = { id: string; title: string; topics: Topic[] };

const groups: Group[] = [
  { id: "tenses", title: "12 thì tiếng Anh", topics: [
    ["Thì hiện tại đơn", "Sự thật, thói quen, lịch trình — và cái bẫy thêm -s.", "Dùng để nói về sự thật, thói quen, lịch trình cố định và trạng thái. Với he/she/it, động từ thường thêm -s/-es; câu phủ định và nghi vấn dùng do/does + động từ nguyên mẫu.", "She works in a bank.", "Cô ấy làm việc tại ngân hàng."],
    ["Hiện tại tiếp diễn", "Việc đang diễn ra, và khi nào không được dùng -ing.", "Diễn tả hành động đang diễn ra hoặc tình huống tạm thời. Cấu trúc: S + am/is/are + V-ing. Một số động từ chỉ trạng thái thường không dùng ở tiếp diễn."],
    ["Hiện tại hoàn thành", "Nối quá khứ với hiện tại — chỗ hay lẫn với quá khứ đơn.", "Cấu trúc: S + have/has + V3. Dùng cho trải nghiệm, kết quả còn liên quan hiện tại và hành động bắt đầu trong quá khứ còn tiếp diễn."],
    ["Hiện tại hoàn thành tiếp diễn", "have/has been V-ing: việc kéo dài từ trước đến giờ, nhấn vào quá trình.", "Cấu trúc: S + have/has been + V-ing. Nhấn mạnh quá trình hoặc khoảng thời gian một hành động diễn ra từ quá khứ đến hiện tại."],
    ["Quá khứ đơn", "Kể chuyện đã xong: động từ bất quy tắc và mốc thời gian.", "Dùng cho hành động đã kết thúc tại một thời điểm/giai đoạn quá khứ. Cấu trúc khẳng định: S + V2/ed; phủ định và nghi vấn dùng did + V nguyên mẫu."],
    ["Quá khứ tiếp diễn", "Một việc đang diễn ra thì việc khác chen vào.", "Cấu trúc: S + was/were + V-ing. Diễn tả hành động đang diễn ra tại một thời điểm quá khứ hoặc làm bối cảnh cho hành động khác xen vào."],
    ["Quá khứ hoàn thành", "had + V3: việc xảy ra trước một việc khác trong quá khứ.", "Cấu trúc: S + had + V3. Dùng để làm rõ hành động nào xảy ra trước khi kể một mốc/hành động khác trong quá khứ."],
    ["Quá khứ hoàn thành tiếp diễn", "had been V-ing: việc kéo dài đến một mốc trong quá khứ.", "Cấu trúc: S + had been + V-ing. Nhấn mạnh quá trình hoặc thời lượng trước một thời điểm/hành động trong quá khứ."],
    ["Tương lai đơn", "will và be going to — chọn cái nào cho đúng ý.", "Cấu trúc: S + will + V nguyên mẫu. Thường dùng cho quyết định tức thời, dự đoán, lời hứa và đề nghị; phân biệt với be going to khi đã có dự định/căn cứ."],
    ["Tương lai tiếp diễn", "will be V-ing: việc sẽ đang diễn ra tại một thời điểm tương lai.", "Cấu trúc: S + will be + V-ing. Nhấn mạnh hành động đang diễn ra tại một thời điểm xác định trong tương lai."],
    ["Tương lai hoàn thành", "will have + V3: việc sẽ xong trước một mốc tương lai.", "Cấu trúc: S + will have + V3. Dùng cho hành động sẽ hoàn tất trước một thời điểm hoặc hành động khác trong tương lai."],
    ["Tương lai hoàn thành tiếp diễn", "will have been V-ing: việc kéo dài được bao lâu tính đến một mốc tương lai.", "Cấu trúc: S + will have been + V-ing. Nhấn mạnh khoảng thời gian một hành động đã diễn ra tính đến mốc tương lai."],
    ["Xem cả 12 thì", "Bảng tra 12 thì: công thức, dấu hiệu, ví dụ cạnh nhau.", "Bài tổng hợp để đối chiếu 12 thì theo ba điểm: mốc thời gian, cấu trúc động từ và mục đích diễn đạt. Hãy xác định ý nghĩa trước khi nhìn dấu hiệu nhận biết."],
    ["Tương lai gần (be going to)", "be going to + V: kế hoạch đã định và dự đoán có căn cứ.", "Cấu trúc: S + am/is/are going to + V nguyên mẫu. Dùng cho dự định đã có hoặc dự đoán dựa trên dấu hiệu hiện tại."]
  ].map(([title, summary, detail, example, translation]) => ({ title, summary, detail, example, translation })) },
  { id: "clauses", title: "Câu & mệnh đề", topics: [
    ["Câu điều kiện", "Loại 0–1–2–3 và câu trộn: if đi với thì nào.", "Câu điều kiện gồm mệnh đề điều kiện (if-clause) và mệnh đề kết quả. Chọn loại câu theo mức độ có thật và mốc thời gian của điều kiện."],
    ["Câu bị động", "Khi đối tượng nhận hành động quan trọng hơn người thực hiện.", "Câu bị động (Passive Voice) dùng để đưa người/vật chịu tác động lên làm chủ ngữ. Công thức lõi là be + V3; be thay đổi theo thì, thể và chủ ngữ mới, còn động từ chính luôn ở phân từ hai. Có thể thêm by + tác nhân khi cần nêu rõ ai thực hiện hành động.", "The report is checked every day.", "Báo cáo được kiểm tra mỗi ngày."],
    ["Mệnh đề quan hệ", "who, which, that — và khi nào lược bỏ được.", "Dùng mệnh đề quan hệ để bổ nghĩa cho danh từ đứng trước. Who thường chỉ người; which chỉ vật/sự việc; that có thể thay thế trong mệnh đề xác định. Phân biệt mệnh đề xác định và không xác định."],
    ["Câu gián tiếp", "Thuật lại lời người khác: lùi thì, đổi đại từ.", "Dùng để thuật lại lời nói/câu hỏi. Cần chú ý động từ tường thuật, lùi thì khi phù hợp, đổi đại từ và trạng từ chỉ thời gian/nơi chốn."],
    ["Câu hỏi đuôi", "…, phải không? Quy tắc đảo dấu và các ngoại lệ.", "Câu hỏi đuôi thường gồm trợ động từ + đại từ chủ ngữ. Mệnh đề khẳng định thường đi với đuôi phủ định và ngược lại; chú ý các trường hợp đặc biệt với I am, let's, nobody…"],
    ["Cấu trúc wish", "Ước điều không có thật ở hiện tại, quá khứ, tương lai.", "Wish diễn tả mong muốn trái với thực tế hoặc điều tiếc nuối. Chọn dạng động từ theo mốc: quá khứ đơn cho hiện tại, quá khứ hoàn thành cho quá khứ, would/could cho mong muốn thay đổi tương lai."],
    ["Câu điều kiện loại 1", "If + hiện tại đơn, will + V — điều có thể xảy ra thật.", "Dùng cho điều kiện có khả năng xảy ra ở hiện tại/tương lai. Mẫu phổ biến: If + S + hiện tại đơn, S + will + V."],
    ["Rút gọn mệnh đề quan hệ", "Bỏ who/which: V-ing, V3/ed, to-V — khi nào rút được.", "Có thể rút gọn khi đại từ quan hệ làm chủ ngữ trong các cấu trúc phù hợp: V-ing cho nghĩa chủ động, V3/ed cho nghĩa bị động, to-V trong một số trường hợp chỉ mục đích/thứ tự."],
    ["Câu điều kiện loại 2", "If + quá khứ đơn, would + V: điều trái với hiện tại.", "Diễn tả giả định không có thật hoặc khó xảy ra ở hiện tại/tương lai. Mẫu: If + S + quá khứ đơn, S + would + V."],
    ["Câu điều kiện loại 3", "If + had V3, would have V3: điều trái với quá khứ.", "Diễn tả giả định trái với sự thật trong quá khứ và kết quả đã không xảy ra. Mẫu: If + S + had + V3, S + would have + V3."],
    ["Đại từ quan hệ", "who, whom, which, that, whose — chọn từ nào, khi nào lược.", "Chọn đại từ theo danh từ được thay thế và chức năng trong mệnh đề: chủ ngữ, tân ngữ hoặc sở hữu. Xem xét giới từ và dấu phẩy trước khi dùng that."],
    ["Câu giả định", "suggest, insist, demand that + S + (should) + V.", "Sau một số động từ/biểu đạt yêu cầu, đề nghị, khuyến nghị, mệnh đề that có thể dùng động từ nguyên mẫu không to; should có thể xuất hiện tùy biến thể tiếng Anh."],
    ["Câu chẻ", "It is/was… that để nhấn mạnh một thành phần câu.", "Cấu trúc cleft sentence tách thông tin để nhấn mạnh người, vật, thời gian, nơi chốn hoặc lý do. Mẫu cơ bản: It is/was + phần nhấn mạnh + that/who + phần còn lại."],
    ["Mệnh đề danh từ", "Mệnh đề bắt đầu bằng that, if/whether, từ để hỏi.", "Mệnh đề danh từ hoạt động như một danh từ: làm chủ ngữ, tân ngữ hoặc bổ ngữ. Có thể bắt đầu bằng that, whether/if hoặc từ để hỏi; giữ trật tự câu kể bên trong mệnh đề."]
  ].map(([title, summary, detail, example, translation]) => ({ title, summary, detail, example, translation })) },
  { id: "comparison", title: "So sánh", topics: [
    ["So sánh hơn", "-er hay more: khi nào thêm đuôi, khi nào thêm more.", "Dùng để so sánh hai đối tượng. Tính từ/trạng từ ngắn thường thêm -er; dạng dài thường dùng more + tính từ/trạng từ + than. Chú ý dạng bất quy tắc và chính tả."],
    ["So sánh nhất", "the + -est / most, và các dạng bất quy tắc.", "Dùng để nói một đối tượng nổi bật nhất trong một nhóm. Mẫu: the + tính từ/trạng từ ngắn-est hoặc the most + dạng dài; chú ý nhóm so sánh và dạng bất quy tắc."],
    ["So sánh bằng", "as … as, và cách phủ định not as … as.", "Mẫu: as + tính từ/trạng từ + as. Dạng phủ định not as/so … as diễn tả không bằng; chú ý dùng dạng nguyên cấp, không dùng -er hoặc more trong cấu trúc này."]
  ].map(([title, summary, detail, example, translation]) => ({ title, summary, detail, example, translation })) },
  { id: "word-types", title: "Từ loại khó nhằn", topics: [
    ["Mạo từ a / an / the", "Thứ tiếng Việt không có nên hay bị bỏ quên nhất.", "A/an giới thiệu danh từ đếm được số ít chưa xác định; the dùng khi người nghe có thể nhận diện đối tượng. Cũng cần xét trường hợp không dùng mạo từ với danh từ số nhiều/không đếm được nói chung."],
    ["Giới từ", "in, on, at… học theo cụm thay vì dịch từng chữ.", "Giới từ thể hiện quan hệ về thời gian, nơi chốn, hướng hoặc cách thức. Học theo cụm từ và ngữ cảnh; không dịch máy móc một giới từ tiếng Việt sang một giới từ tiếng Anh."],
    ["Động từ khuyết thiếu", "can, must, should — mức độ chắc chắn và lịch sự.", "Modal verbs diễn tả khả năng, sự cho phép, nghĩa vụ, lời khuyên hoặc suy đoán. Sau modal verb thường là động từ nguyên mẫu không to; bản thân modal không chia -s ở ngôi thứ ba."],
    ["Danh động từ & to-V", "enjoy doing hay want to do — theo sau động từ nào.", "Gerund (V-ing) và infinitive (to-V) có thể làm chủ ngữ/tân ngữ hoặc bổ ngữ. Một số động từ chỉ đi với một dạng; một số đi với cả hai nhưng khác nghĩa."],
    ["Từ loại trong tiếng Anh", "Danh, động, tính, trạng… nhận biết qua vị trí và đuôi từ.", "Nhận diện noun, verb, adjective và adverb dựa vào chức năng trong câu, vị trí và hậu tố thường gặp. Khi làm word form, xác định chỗ trống cần đảm nhiệm vai trò gì trước."],
    ["Danh từ", "Đếm được hay không, số ít số nhiều, và vị trí trong câu.", "Danh từ gọi tên người, vật, nơi chốn, ý tưởng. Xác định danh từ đếm được/không đếm được, số ít/số nhiều, sở hữu cách và vai trò chủ ngữ/tân ngữ."],
    ["Tính từ", "Đứng trước danh từ hay sau be — và đuôi -ed / -ing.", "Tính từ bổ nghĩa cho danh từ hoặc đứng sau linking verb. Phân biệt -ed (cảm nhận của người/vật) và -ing (đặc điểm gây ra cảm nhận) theo ngữ cảnh."],
    ["Trạng từ", "Bổ nghĩa cho động từ, tính từ, cả câu — đặt ở đâu cho đúng.", "Trạng từ bổ nghĩa cho động từ, tính từ, trạng từ khác hoặc toàn câu. Vị trí phụ thuộc loại trạng từ; không phải mọi trạng từ đều chỉ thêm -ly."],
    ["Liên từ", "and, but, because, although — nối từ, nối vế, nối ý.", "Liên từ nối từ, cụm từ hoặc mệnh đề. Phân biệt liên từ đẳng lập và phụ thuộc; chú ý cấu trúc song song và tránh nối hai mệnh đề độc lập bằng dấu phẩy đơn."],
    ["Tính từ sở hữu", "my, your, his, her, its… — khác gì mine, yours.", "Tính từ sở hữu đứng trước danh từ để xác định người/vật sở hữu: my book, their house. Không đứng một mình như đại từ sở hữu."],
    ["Sở hữu cách", "’s hay of: Lan’s book, the students’ books.", "Dùng apostrophe-s với người/động vật và một số cách diễn đạt thời gian; danh từ số nhiều tận cùng -s thường chỉ thêm dấu nháy. Of thường dùng với vật hoặc quan hệ phức tạp."],
    ["Word form", "Cho dạng đúng của từ: nhìn vị trí, chọn đuôi từ.", "Bài word form yêu cầu đổi dạng từ gốc. Xác định vị trí ngữ pháp trước, sau đó xét tiền tố/hậu tố, nghĩa tích cực-tiêu cực và dạng số ít/số nhiều."],
    ["Phrasal verb", "Cụm động từ: tách được hay không, và nhóm hay gặp nhất.", "Phrasal verb kết hợp động từ với particle/giới từ để tạo nghĩa mới. Cần học theo cụm và xác định cụm có thể tách hay không, đặc biệt khi tân ngữ là đại từ."],
    ["Linking verb", "be, seem, look, become… — theo sau là tính từ.", "Linking verbs nối chủ ngữ với subject complement mô tả hoặc định danh chủ ngữ. Sau các động từ này thường dùng tính từ, không phải trạng từ chỉ cách thức."],
    ["Đại từ nhân xưng", "I, you, he, she, it, we, they và dạng tân ngữ.", "Đại từ nhân xưng thay cho danh từ. Phân biệt dạng chủ ngữ (I, she, they) và dạng tân ngữ (me, her, them) theo vị trí trong câu."],
    ["Đại từ sở hữu", "mine, yours, his, hers, ours, theirs — đứng một mình.", "Đại từ sở hữu thay cho cụm tính từ sở hữu + danh từ, tránh lặp danh từ: This book is mine. Không đặt thêm danh từ ngay sau đại từ sở hữu."],
    ["Đại từ phản thân", "myself, yourself, themselves… và ba cách dùng.", "Dùng khi chủ ngữ và tân ngữ cùng chỉ một đối tượng, để nhấn mạnh hoặc trong một số cụm cố định. Đại từ phải hòa hợp với chủ ngữ."],
    ["Đại từ bất định", "someone, anything, nobody, everyone — chia số ít.", "Các đại từ như someone, anybody, nothing, everyone thường đi với động từ số ít. Đại từ chỉ người/vật không xác định; lựa chọn dạng -body/-one/-thing theo nghĩa và câu."],
    ["Lượng từ", "much, many, few, little, a lot of… đi với danh từ nào.", "Chọn lượng từ theo danh từ đếm được hay không đếm được và sắc thái nghĩa. Many/few dùng với danh từ đếm được số nhiều; much/little dùng với danh từ không đếm được."],
    ["Tân ngữ", "Tân ngữ trực tiếp, gián tiếp và tân ngữ của giới từ.", "Tân ngữ nhận tác động của động từ hoặc đứng sau giới từ. Phân biệt direct object và indirect object; một số động từ cho phép hai cách sắp xếp tân ngữ."],
    ["Cụm danh từ", "Từ hạn định + tính từ + danh từ chính + bổ ngữ sau.", "Cụm danh từ có danh từ chính và các thành phần đứng trước/sau để xác định, mô tả hoặc bổ nghĩa. Xác định head noun để chia động từ đúng."],
    ["Động từ to be", "am, is, are, was, were, been — chia theo ngôi và thì.", "Be là động từ chính hoặc trợ động từ. Chọn dạng theo chủ ngữ và thì; dùng để nối với danh từ/tính từ/cụm nơi chốn hoặc tạo tiếp diễn và bị động."],
    ["Danh từ đếm được và không đếm được", "Cách nhận biết, và những danh từ hay đếm nhầm.", "Danh từ đếm được có dạng số ít/số nhiều và dùng được với a/an; danh từ không đếm được thường không có số nhiều và kết hợp với lượng từ phù hợp. Một số danh từ đổi loại theo nghĩa."],
    ["Trạng từ chỉ tần suất", "always, usually, often, never — mức độ và vị trí.", "Diễn tả mức độ thường xuyên. Thường đứng trước động từ thường, sau be và sau trợ động từ đầu tiên; cụm như every day thường đứng cuối câu."],
    ["To V hay V-ing", "Bảng tra động từ theo sau là to V, V-ing, hay cả hai.", "Một số động từ theo sau bởi to-V, một số bởi V-ing; nhóm khác dùng cả hai nhưng có thể đổi nghĩa. Học động từ đi kèm ví dụ và ngữ cảnh thay vì chỉ ghi nhớ công thức rời."]
  ].map(([title, summary, detail, example, translation]) => ({ title, summary, detail, example, translation })) },
  { id: "agreement", title: "Hoà hợp & trật tự", topics: [
    ["Hoà hợp chủ ngữ – động từ", "Chủ ngữ số ít hay số nhiều kéo theo động từ chia cho khớp.", "Động từ phải hòa hợp với chủ ngữ chính, không nhất thiết với danh từ đứng gần nhất. Chú ý each/every, đại từ bất định, cụm of, either…or và neither…nor."],
    ["Trật tự tính từ", "a beautiful small old table — thứ tự không được đảo.", "Khi nhiều tính từ đứng trước danh từ, thứ tự thường theo nhóm ý kiến, kích thước, tuổi, hình dáng, màu sắc, nguồn gốc, chất liệu, mục đích. Không cần nhồi nhiều tính từ nếu không tự nhiên."],
    ["Đảo ngữ", "Đưa cụm phủ định lên đầu câu: Never have I…", "Đảo ngữ đặt trợ động từ/modal verb trước chủ ngữ sau một số trạng từ/cụm phủ định hoặc giới hạn ở đầu câu. Cần giữ đúng thì và dạng trợ động từ; không đảo với mọi trạng từ." ]
  ].map(([title, summary, detail, example, translation]) => ({ title, summary, detail, example, translation })) },
  { id: "structures", title: "Cấu trúc thông dụng", topics: [
    ["Cấu trúc used to", "used to V, be used to V-ing, get used to V-ing.", "Used to + V nói về thói quen/trạng thái trong quá khứ không còn đúng hiện tại. Be used to + V-ing/noun là quen với; get used to là dần trở nên quen."],
    ["Cấu trúc would rather", "would rather V, would rather + S + V lùi thì.", "Would rather diễn tả sự thích lựa chọn này hơn lựa chọn khác. Có thể dùng would rather + V nguyên mẫu hoặc would rather + chủ ngữ + quá khứ đơn để nói mong muốn về người khác."],
    ["Cấu trúc prefer", "prefer A to B, prefer to V rather than V, would prefer.", "Prefer diễn tả sở thích chung: prefer A to B, prefer V-ing to V-ing hoặc prefer to V rather than V. Would prefer thường nói lựa chọn cụ thể trong tình huống."],
    ["Cấu trúc suggest", "suggest V-ing hay suggest that S (should) V.", "Suggest + V-ing khi đề xuất hành động chung; suggest that + chủ ngữ + (should) + động từ nguyên mẫu khi nêu rõ người thực hiện. Không dùng suggest + người + to-V theo cấu trúc thông thường."],
    ["Despite, in spite of, although", "Cùng nghĩa “mặc dù” nhưng theo sau khác nhau.", "Although/even though theo sau bởi mệnh đề; despite/in spite of theo sau bởi danh từ, cụm danh từ hoặc V-ing. Có thể dùng despite the fact that + mệnh đề."],
    ["When và while", "Việc xen ngang hay hai việc song song — chọn thì nào.", "When thường giới thiệu thời điểm/sự kiện; while nhấn mạnh khoảng thời gian hoặc hai hành động song song. Chọn thì theo quan hệ thời gian, không chỉ dựa vào một từ khóa."],
    ["Either … or, neither … nor", "Hoặc… hoặc, không… cũng không — và cách chia động từ.", "Either…or diễn tả lựa chọn; neither…nor phủ định cả hai. Khi làm chủ ngữ ghép, động từ thường hòa hợp với thành phần gần nó nhất trong cấu trúc chuẩn."],
    ["Some và any", "Khẳng định, phủ định, câu hỏi — và các ngoại lệ.", "Some thường xuất hiện trong câu khẳng định và lời mời/đề nghị; any thường dùng trong phủ định, nghi vấn và nghĩa bất kỳ. Lựa chọn còn tùy ý nghĩa và ngữ cảnh."],
    ["Giới từ in, on, at", "Thời gian và nơi chốn: từ rộng đến hẹp.", "In thường dùng với khoảng thời gian/khu vực; on với ngày/bề mặt; at với thời điểm cụ thể/địa điểm xác định. Đây là xu hướng phổ biến, cần học cả cụm cố định và ngoại lệ."],
    ["Viết lại câu", "Các dạng viết lại câu nghĩa không đổi hay ra trong đề.", "Giữ nguyên ý nghĩa khi đổi cấu trúc: chủ động-bị động, trực tiếp-gián tiếp, so sánh, điều kiện, although/despite, too/enough… Kiểm tra thì, chủ ngữ, phủ định và sắc thái nghĩa sau khi đổi."],
    ["Cấu trúc as soon as", "Ngay khi: chia thì thế nào, vì sao không dùng will.", "As soon as nối hai sự việc có quan hệ thời gian. Khi nói về tương lai, mệnh đề thời gian thường dùng hiện tại đơn, còn mệnh đề chính có thể dùng will + V."],
    ["Cấu trúc by the time", "Dấu hiệu của quá khứ hoàn thành và tương lai hoàn thành.", "By the time xác định một mốc mà trước đó hành động đã hoàn tất. Dùng quá khứ hoàn thành khi mốc ở quá khứ; tương lai hoàn thành khi mốc ở tương lai."],
    ["Cấu trúc not only… but also", "Không những… mà còn: song song và đảo ngữ.", "Nối hai thành phần song song về ngữ pháp. Khi not only đứng đầu câu/mệnh đề để nhấn mạnh, có thể cần đảo trợ động từ lên trước chủ ngữ."],
    ["Because và because of", "Because + mệnh đề, because of + danh từ hoặc V-ing.", "Because giới thiệu mệnh đề có chủ ngữ và động từ; because of theo sau bởi danh từ/cụm danh từ/V-ing. Không dùng because of trực tiếp trước một mệnh đề hữu hạn."],
    ["Cấu trúc so… that và such… that", "Quá… đến nỗi: so + tính từ, such + danh từ.", "So + adjective/adverb + that + clause; such + (a/an) + adjective + noun + that + clause. Chọn cấu trúc theo thành phần theo sau so/such."],
    ["Cấu trúc too… to và enough… to", "Quá… không thể, đủ… để — và vị trí của enough.", "Too + adjective/adverb + to-V diễn tả quá mức để làm gì; adjective/adverb + enough + to-V diễn tả đủ mức. Enough đứng trước danh từ nhưng sau tính từ/trạng từ."],
    ["Since và for", "Since + mốc thời gian, for + khoảng thời gian.", "Since chỉ điểm bắt đầu; for chỉ khoảng thời gian. Thường gặp với hiện tại hoàn thành/hiện tại hoàn thành tiếp diễn, nhưng thì cụ thể phụ thuộc ý nghĩa và mốc thời gian."],
    ["Cấu trúc had better", "Lời khuyên mạnh: had better (not) + V nguyên mẫu.", "Had better + V nguyên mẫu dùng để đưa lời khuyên mạnh hoặc cảnh báo về tình huống cụ thể. Phủ định đặt not sau better; không thêm to trước động từ."],
    ["Các cấu trúc tiếng Anh thông dụng", "Bảng tra các cấu trúc hay gặp, xếp theo nhóm nghĩa.", "Ôn tập các mẫu câu thường dùng theo chức năng: đề nghị, lời khuyên, nguyên nhân-kết quả, nhượng bộ, mục đích, sở thích và diễn đạt mức độ. Hãy học cấu trúc trong câu hoàn chỉnh."]
  ].map(([title, summary, detail, example, translation]) => ({ title, summary, detail, example, translation })) }
];

function getFormula(topic: Topic): { formula: string[]; notes: string[] } {
  const t = topic.title.toLowerCase();
  if (t.includes("bị động")) return {
    formula: [
      "Công thức lõi: S + be (chia theo thì) + V3/ed (+ by + O).",
      "Chủ động: S + V + O → Bị động: O + be + V3 (+ by + S).",
      "Modal: S + modal + be + V3; modal hoàn thành: S + modal + have been + V3.",
      "Tiếp diễn: be + being + V3; hoàn thành: have/has/had + been + V3.",
      "Động từ chính luôn ở V3; chỉ trợ động từ be thay đổi theo thì, chủ ngữ và cấu trúc."
    ],
    notes: [
      "Chỉ chuyển được câu có tân ngữ phù hợp; không lấy trạng ngữ thời gian/nơi chốn làm chủ ngữ bị động.",
      "By + tác nhân không bắt buộc. Bỏ đi khi không biết, không quan trọng hoặc đã rõ người thực hiện.",
      "Sau by dùng đại từ tân ngữ: me, him, her, us, them; dùng with để chỉ dụng cụ trong nhiều trường hợp.",
      "Khi chuyển câu, phải giữ nguyên thì, phủ định, nghi vấn, trạng từ và ý nghĩa của câu gốc."
    ]
  };
  if (t.includes("hiện tại đơn")) return { formula: ["Khẳng định: S + V(s/es)", "Phủ định: S + do/does + not + V nguyên mẫu", "Nghi vấn: Do/Does + S + V nguyên mẫu?", "Với be: S + am/is/are (+ not) …; đảo am/is/are lên trước S khi hỏi."], notes: ["He/She/It và danh từ số ít: thêm -s/-es.", "Sau do/does, động từ chính luôn ở nguyên mẫu.", "Động từ tận cùng phụ âm + y đổi y thành -ies; have → has."] };
  if (t.includes("tiếp diễn")) return { formula: ["Khẳng định: S + am/is/are + V-ing", "Phủ định: S + am/is/are + not + V-ing", "Nghi vấn: Am/Is/Are + S + V-ing?"], notes: ["Động từ tận cùng -e thường bỏ e trước -ing: make → making.", "Một số động từ gấp đôi phụ âm cuối: run → running.", "Động từ chỉ trạng thái như know, believe, own thường không dùng ở tiếp diễn trong nghĩa thông thường."] };
  if (t.includes("hoàn thành tiếp diễn")) return { formula: ["Hiện tại: S + have/has + been + V-ing", "Quá khứ: S + had + been + V-ing", "Tương lai: S + will + have + been + V-ing"], notes: ["Nhấn mạnh quá trình hoặc thời lượng.", "Since đi với mốc bắt đầu; for đi với khoảng thời gian.", "Có thể dùng hiện tại hoàn thành đơn với động từ trạng thái."] };
  if (t.includes("hoàn thành")) return { formula: ["Hiện tại: S + have/has + V3", "Quá khứ: S + had + V3", "Tương lai: S + will + have + V3", "Phủ định: thêm not sau trợ động từ; câu hỏi: đảo trợ động từ lên trước chủ ngữ."], notes: ["V3 là phân từ quá khứ; cần học cả dạng bất quy tắc.", "Already, just, yet, ever, never thường gặp với hiện tại hoàn thành.", "Không dùng hiện tại hoàn thành với mốc quá khứ đã kết thúc như yesterday hoặc in 2020."] };
  if (t.includes("quá khứ đơn")) return { formula: ["Khẳng định: S + V2/ed", "Phủ định: S + did not + V nguyên mẫu", "Nghi vấn: Did + S + V nguyên mẫu?", "Be: was/were + …"], notes: ["Động từ có quy tắc thêm -ed; động từ bất quy tắc dùng V2.", "Sau did/didn't, động từ trở về nguyên mẫu.", "Dùng với mốc quá khứ đã kết thúc: yesterday, last week, in 2019."] };
  if (t.includes("quá khứ tiếp diễn")) return { formula: ["S + was/were + V-ing", "Phủ định: S + was/were + not + V-ing", "Nghi vấn: Was/Were + S + V-ing?"], notes: ["Một hành động đang diễn ra thì hành động khác xen vào: was/were V-ing + when + past simple.", "Hai hành động song song thường dùng while + past continuous."] };
  if (t.includes("tương lai")) return { formula: ["Will: S + will + V nguyên mẫu", "Be going to: S + am/is/are going to + V", "Future continuous: will be + V-ing", "Future perfect: will have + V3"], notes: ["Will thường diễn tả quyết định tức thời, lời hứa, dự đoán.", "Be going to thường diễn tả dự định đã có hoặc dự đoán có căn cứ.", "Mệnh đề thời gian/điều kiện nói về tương lai thường dùng hiện tại đơn sau when, before, after, until, as soon as, if."] };
  if (t.includes("bị động")) return { formula: ["Công thức chung: S + be (chia theo thì) + V3/ed (+ by + tác nhân)", "Hiện tại đơn: am/is/are + V3", "Quá khứ đơn: was/were + V3", "Hiện tại tiếp diễn: am/is/are + being + V3", "Hiện tại hoàn thành: have/has + been + V3", "Tương lai đơn: will + be + V3", "Động từ khuyết thiếu: modal + be + V3"], notes: ["Tân ngữ của câu chủ động trở thành chủ ngữ câu bị động.", "Chia be theo thì và theo chủ ngữ mới; V3 không đổi.", "By + tác nhân có thể bỏ nếu không quan trọng, không rõ hoặc đã hiển nhiên.", "Chỉ chuyển bị động với ngoại động từ có tân ngữ phù hợp; không đổi máy móc arrive, happen, sleep…"] };
  if (t.includes("điều kiện")) return { formula: ["Loại 0: If + hiện tại đơn, hiện tại đơn", "Loại 1: If + hiện tại đơn, will/can/may + V", "Loại 2: If + quá khứ đơn, would/could + V", "Loại 3: If + had + V3, would/could have + V3", "Hỗn hợp: kết hợp mệnh đề điều kiện và kết quả ở hai mốc thời gian khác nhau."], notes: ["Mệnh đề if thường không dùng will để chỉ tương lai.", "If I were you là mẫu giả định phổ biến.", "Unless thường tương đương if…not; tránh phủ định kép ngoài ý định."] };
  if (t.includes("so sánh hơn")) return { formula: ["Tính từ ngắn: adj-er + than", "Tính từ dài: more + adj + than", "So sánh kém: less + adj + than", "Bất quy tắc: good/well → better; bad/badly → worse; far → farther/further"], notes: ["Tận cùng -e thêm -r; phụ âm + y đổi thành -ier.", "Dạng CVC một âm tiết thường gấp đôi phụ âm cuối: big → bigger.", "Không dùng đồng thời more và -er."] };
  if (t.includes("so sánh nhất")) return { formula: ["Tính từ ngắn: the + adj-est", "Tính từ dài: the most + adj", "So sánh kém nhất: the least + adj", "Bất quy tắc: good → the best; bad → the worst"], notes: ["Thường xác định phạm vi nhóm bằng in/of.", "Tính từ tận cùng -y thường đổi y thành i trước -est.", "Không dùng the most tallest."] };
  if (t.includes("so sánh bằng")) return { formula: ["Khẳng định: as + adj/adv nguyên dạng + as", "Phủ định: not as/so + adj/adv nguyên dạng + as", "Số lượng: as many + danh từ đếm được số nhiều + as; as much + danh từ không đếm được + as"], notes: ["Không thêm -er hoặc more trong cấu trúc as…as.", "Có thể dùng as…as với trạng từ để so cách thực hiện hành động."] };
  if (t.includes("hoà hợp") || t.includes("hòa hợp")) return { formula: ["Chủ ngữ số ít → động từ số ít; chủ ngữ số nhiều → động từ số nhiều.", "A and B thường đi với động từ số nhiều.", "Either…or / neither…nor / not only…but also: động từ thường hoà hợp với chủ ngữ gần nhất.", "Together with / as well as / along with: động từ theo chủ ngữ chính đứng trước."], notes: ["Each, every, everyone, somebody thường đi với động từ số ít.", "Cụm of chen giữa không làm thay đổi số của danh từ chính.", "A number of + N số nhiều; the number of + N số nhiều thường đi với động từ số ít."] };
  if (t.includes("mạo từ")) return { formula: ["a/an + danh từ đếm được số ít, chưa xác định", "the + danh từ đã xác định hoặc người nghe nhận diện được", "Ø (không mạo từ): danh từ số nhiều/không đếm được khi nói chung"], notes: ["Chọn a/an theo âm đầu, không chỉ theo chữ cái: an hour, a university.", "The dùng cho vật duy nhất trong ngữ cảnh, so sánh nhất và một số tên địa lý.", "Không dùng a/an trước danh từ số nhiều hoặc không đếm được."] };
  if (t.includes("giới từ") || t.includes("in, on, at")) return { formula: ["IN: tháng, năm, mùa, buổi trong ngày; không gian/khu vực", "ON: ngày, thứ, ngày cụ thể; bề mặt", "AT: giờ cụ thể, thời điểm, địa điểm xác định"], notes: ["Học giới từ theo cụm: interested in, depend on, good at.", "Có ngoại lệ cố định: at night, in the morning, on time, in time.", "Không dịch từng chữ từ tiếng Việt sang tiếng Anh."] };
  if (t.includes("modal") || t.includes("khuyết thiếu")) return { formula: ["S + modal + V nguyên mẫu (không to)", "Phủ định: modal + not + V", "Nghi vấn: Modal + S + V?", "Modal hoàn thành: modal + have + V3"], notes: ["Can/could: khả năng, cho phép; must: nghĩa vụ/suy luận mạnh.", "Should: lời khuyên; may/might: khả năng; mustn't: cấm; don't have to: không cần.", "Modal không thêm -s ở ngôi thứ ba."] };
  if (t.includes("gerund") || t.includes("danh động từ") || t.includes("to v") || t.includes("v-ing")) return { formula: ["Gerund: V-ing; có thể làm chủ ngữ, tân ngữ hoặc đứng sau giới từ.", "Infinitive: to + V; thường diễn tả mục đích, ý định hoặc theo sau một số động từ.", "Bare infinitive: V nguyên mẫu không to sau modal verbs và một số cấu trúc đặc biệt."], notes: ["Enjoy, avoid, finish thường theo sau V-ing.", "Want, decide, hope thường theo sau to-V.", "Stop, remember, forget, try có thể đổi nghĩa theo V-ing/to-V."] };
  if (t.includes("wish")) return { formula: ["Ước hiện tại: S + wish(es) + S + V2/were", "Ước quá khứ: S + wish(es) + S + had + V3", "Mong muốn thay đổi tương lai: S + wish(es) + S + would/could + V"], notes: ["Thì quá khứ trong mệnh đề wish biểu thị khoảng cách với thực tế, không nhất thiết là quá khứ thời gian.", "Were thường được ưu tiên trong giả định trang trọng."] };
  if (t.includes("gián tiếp") || t.includes("tường thuật")) return { formula: ["Câu kể: S + said (that) + S + V lùi thì khi cần", "Tell + O + (that) + clause; say thường không có tân ngữ người ngay sau nó.", "Yes/No question: asked + if/whether + S + V", "Wh-question: asked + wh-word + S + V"], notes: ["Đổi đại từ, tính sở hữu, trạng từ thời gian/nơi chốn theo ngữ cảnh.", "Không đảo trợ động từ trong câu hỏi gián tiếp.", "Không nhất thiết lùi thì khi thông tin vẫn đúng hoặc động từ tường thuật ở hiện tại."] };
  if (t.includes("quan hệ")) return { formula: ["who: người, làm chủ ngữ", "whom: người, làm tân ngữ (trang trọng)", "which: vật/sự việc; that: người/vật trong mệnh đề xác định", "whose: sở hữu", "where/when/why: trạng từ quan hệ chỉ nơi chốn/thời gian/lý do"], notes: ["Mệnh đề không xác định có dấu phẩy và không dùng that.", "Có thể lược đại từ quan hệ khi nó làm tân ngữ trong mệnh đề xác định.", "Không lược đại từ quan hệ làm chủ ngữ theo cách thông thường."] };
  if (t.includes("câu hỏi đuôi")) return { formula: ["Mệnh đề khẳng định + đuôi phủ định", "Mệnh đề phủ định + đuôi khẳng định", "Trợ động từ ở đuôi phải khớp thì; đại từ ở đuôi thay cho chủ ngữ"], notes: ["I am → aren't I?; Let's… → shall we?", "Nobody/never/hardly mang nghĩa phủ định nên đuôi thường khẳng định.", "There is/are → isn't/aren't there?"] };
  if (t.includes("đảo ngữ")) return { formula: ["Trạng từ phủ định + trợ động từ + S + V", "Never/Rarely/Seldom + auxiliary + S + V", "Not until… + auxiliary + S + V", "Only after/when/by… + auxiliary + S + V"], notes: ["Chỉ đảo trợ động từ, không đảo động từ chính đơn lẻ.", "Nếu câu chưa có trợ động từ, dùng do/does/did.", "Đảo ngữ điều kiện: Should/Were/Had + S… thay cho If."] };
  if (t.includes("tính từ") && t.includes("trật tự")) return { formula: ["Opinion → Size → Age → Shape → Colour → Origin → Material → Purpose → Noun", "Ý kiến → kích thước → tuổi → hình dạng → màu sắc → nguồn gốc → chất liệu → mục đích → danh từ"], notes: ["Không phải lúc nào cũng cần đủ mọi nhóm tính từ.", "Tính từ mục đích thường đứng sát danh từ.", "Khi có nhiều tính từ cùng nhóm, có thể cần dấu phẩy hoặc and."] };
  if (t.includes("used to")) return { formula: ["used to + V: thói quen/trạng thái trong quá khứ, nay không còn", "be used to + N/V-ing: quen với", "get used to + N/V-ing: dần quen với"], notes: ["Sau did/didn't dùng use to trong câu hỏi/phủ định.", "Be used to không đồng nghĩa used to; to ở đây là giới từ nên theo sau là danh từ/V-ing."] };
  if (t.includes("would rather")) return { formula: ["would rather + V nguyên mẫu", "would rather not + V", "would rather + S + V2: muốn người khác làm/không làm điều gì ở hiện tại hoặc tương lai", "would rather + S + had + V3: tiếc/ước về việc quá khứ"], notes: ["Không thêm to sau would rather.", "Khi hai chủ ngữ khác nhau, mệnh đề sau rather thường dùng dạng quá khứ giả định."] };
  if (t.includes("prefer")) return { formula: ["prefer A to B", "prefer V-ing to V-ing", "prefer to V rather than (to) V", "would prefer + to V: lựa chọn cụ thể"], notes: ["Giữ hai thành phần so sánh song song.", "Không dùng than sau prefer A to B."] };
  if (t.includes("suggest")) return { formula: ["suggest + V-ing", "suggest that + S + (should) + V nguyên mẫu", "suggest + danh từ/cụm danh từ"], notes: ["Không dùng suggest + người + to-V theo cấu trúc chuẩn thông dụng.", "Sau suggest that, động từ nguyên mẫu không chia theo chủ ngữ."] };
  if (t.includes("despite") || t.includes("although")) return { formula: ["Although/Even though + S + V, S + V", "Despite/In spite of + N/cụm N/V-ing", "Despite the fact that + S + V"], notes: ["Không đặt trực tiếp một mệnh đề hữu hạn sau despite.", "Không dùng although… but trong cùng cấu trúc chuẩn."] };
  if (t.includes("because")) return { formula: ["because + S + V", "because of + N/cụm N/V-ing", "due to/owing to + N/cụm N"], notes: ["Phân biệt nguyên nhân (because) với kết quả (so/therefore).", "Khi đổi because thành because of, cần chuyển mệnh đề thành cụm danh từ hoặc V-ing mà vẫn giữ nghĩa."] };
  if (t.includes("so… that") || t.includes("such… that")) return { formula: ["so + adj/adv + that + S + V", "such + (a/an) + adj + N + that + S + V", "so many/few + danh từ đếm được; so much/little + danh từ không đếm được"], notes: ["So bổ nghĩa trực tiếp cho tính từ/trạng từ; such đi với cụm danh từ.", "Không bỏ mạo từ a/an trong such a + adj + danh từ số ít đếm được."] };
  if (t.includes("too") || t.includes("enough")) return { formula: ["too + adj/adv + (for O) + to-V", "adj/adv + enough + (for O) + to-V", "enough + noun"], notes: ["Enough đứng sau tính từ/trạng từ nhưng đứng trước danh từ.", "Too…to diễn tả quá mức; enough…to diễn tả đủ mức.", "Có thể cần đổi đại từ/tân ngữ khi viết lại câu."] };
  if (t.includes("since và for") || t.includes("since và for")) return { formula: ["since + mốc bắt đầu", "for + khoảng thời gian", "S + have/has + V3 hoặc have/has been + V-ing + since/for"], notes: ["Since Monday / since 2020; for two hours / for a long time.", "Không dùng since với khoảng thời gian nếu không có cấu trúc đặc biệt."] };
  if (t.includes("as soon as")) return { formula: ["Tương lai: S + will + V … as soon as + S + hiện tại đơn", "Quá khứ: as soon as + past simple, past simple/past perfect tuỳ trình tự", "as soon as = ngay khi; no sooner…than là cấu trúc nhấn mạnh tương ứng"], notes: ["Không dùng will trong mệnh đề thời gian as soon as theo nghĩa tương lai thông thường.", "Xác định hành động nào xảy ra trước nếu cần dùng past perfect."] };
  if (t.includes("by the time")) return { formula: ["Mốc quá khứ: By the time + past simple, past perfect", "Mốc tương lai: By the time + present simple, future perfect", "By + thời điểm thường nhấn mạnh hạn hoàn thành"], notes: ["By the time giới thiệu mốc; hành động đã hoàn tất trước mốc thường dùng perfect.", "Không nhầm với when: by the time nhấn mạnh tính hoàn tất."] };
  if (t.includes("not only")) return { formula: ["not only A but also B", "Not only + auxiliary + S + V, but S also + V", "Either…or / neither…nor cũng cần cấu trúc song song"], notes: ["A và B phải cùng loại ngữ pháp: danh từ với danh từ, V-ing với V-ing…", "Khi not only đứng đầu câu để nhấn mạnh, đảo trợ động từ ở mệnh đề đầu."] };
  if (t.includes("had better")) return { formula: ["S + had better + V nguyên mẫu", "S + had better not + V", "Had + S + better + V? (câu hỏi ít gặp)"], notes: ["Had better thường đưa lời khuyên mạnh gắn với tình huống cụ thể.", "Không thêm to sau better; không chia had theo chủ ngữ."] };
  if (t.includes("some và any")) return { formula: ["some + N: thường dùng trong câu khẳng định", "any + N: thường dùng trong câu phủ định/nghi vấn", "some trong lời mời/đề nghị; any = bất kỳ trong câu khẳng định"], notes: ["Some/any có thể đi với danh từ đếm được số nhiều hoặc không đếm được.", "Someone/something thường dùng trong câu khẳng định; anyone/anything trong phủ định, nghi vấn và nghĩa bất kỳ."] };
  if (t.includes("câu hỏi đuôi")) return { formula: ["Câu khẳng định + trợ động từ phủ định + đại từ?", "Câu phủ định + trợ động từ khẳng định + đại từ?", "Be → be; modal → modal; động từ thường → do/does/did"], notes: ["Đuôi câu phải khớp thì và chủ ngữ.", "I am → aren't I?; Let's → shall we?; mệnh lệnh → will you? trong nhiều ngữ cảnh.", "Các từ mang nghĩa phủ định như never, nobody, hardly thường đi với đuôi khẳng định."] };
  if (t.includes("câu giả định")) return { formula: ["suggest/insist/demand/recommend + that + S + (should) + V nguyên mẫu", "It is essential/important/necessary that + S + (should) + V", "would rather / wish / as if có các mẫu giả định riêng"], notes: ["Động từ trong mệnh đề that không chia theo ngôi khi dùng subjunctive mandative.", "Should có thể được lược trong nhiều biến thể tiếng Anh.", "Phân biệt câu giả định với câu điều kiện và câu ước."] };
  if (t.includes("câu chẻ")) return { formula: ["It is/was + thành phần nhấn mạnh + that/who + phần còn lại", "What + S + V + is/was + phần được nhấn mạnh", "The reason why… is that…"], notes: ["Dùng it is/was để nhấn mạnh người, vật, thời gian, nơi chốn hoặc lý do.", "Who thường dùng khi nhấn mạnh người; that dùng trong nhiều trường hợp khác.", "Chọn is/was theo thời gian và cấu trúc câu gốc."] };
  if (t.includes("mệnh đề danh từ")) return { formula: ["that + S + V", "whether/if + S + V", "wh-word + S + V", "Mệnh đề danh từ có thể làm chủ ngữ, tân ngữ hoặc bổ ngữ"], notes: ["Trật tự bên trong mệnh đề danh từ là trật tự câu kể, không đảo trợ động từ.", "Whether dùng được trước to-V và sau giới từ; if không dùng trong các vị trí đó theo cách thông thường.", "That có thể được lược khi làm tân ngữ trong nhiều trường hợp."] };
  if (t.includes("either") || t.includes("neither")) return { formula: ["either A or B: hoặc A hoặc B", "neither A nor B: cả A lẫn B đều không", "both A and B: cả A và B", "not only A but also B: không những A mà còn B"], notes: ["Giữ hai vế song song về cấu trúc.", "Với either…or và neither…nor làm chủ ngữ, động từ thường theo chủ ngữ gần nhất.", "Neither đã mang nghĩa phủ định; không thêm not lần nữa."] };
  if (t.includes("when và while") || t.includes("when và while")) return { formula: ["while + past continuous: hành động đang diễn ra trong một khoảng thời gian", "when + past simple: sự kiện xen vào hoặc mốc thời gian", "while + past continuous, past continuous: hai hành động song song"], notes: ["When có thể đi với nhiều thì; không phải lúc nào cũng chỉ dùng quá khứ đơn.", "Chọn thì theo quan hệ thời gian và ý nghĩa, không dựa riêng vào when/while."] };
  if (t.includes("phrasal verb")) return { formula: ["Verb + particle: look up, turn off, give up", "Separable: turn the light off / turn off the light", "Inseparable: look after the child (không tách look và after)", "Với đại từ tân ngữ, cụm tách được thường đặt đại từ ở giữa: turn it off"], notes: ["Tra nghĩa theo cả cụm, vì nghĩa có thể khác nghĩa từng từ.", "Ghi nhớ cụm nào tách được và cụm nào không.", "Học phrasal verb trong câu và ngữ cảnh thực tế."] };
  if (t.includes("linking verb")) return { formula: ["S + linking verb + adjective/noun complement", "be, seem, become, feel, look, sound, smell, taste, remain…", "S + look + adjective (không dùng trạng từ khi mô tả trạng thái)"], notes: ["Linking verb nối chủ ngữ với đặc điểm/trạng thái.", "Một số động từ vừa là linking verb vừa là action verb tuỳ nghĩa: look at / look tired.", "Phân biệt feel good (trạng thái) với feel the fabric carefully (hành động)."] };
  if (t.includes("tính từ sở hữu")) return { formula: ["I → my; you → your; he → his; she → her; it → its; we → our; they → their", "Possessive adjective + noun: my phone, their house", "Không dùng mạo từ trước tính từ sở hữu: my book, không phải the my book"], notes: ["Tính từ sở hữu luôn đi kèm danh từ.", "Its không có dấu nháy; it's là viết tắt của it is/it has.", "Chủ sở hữu quyết định dạng my/your/his…, không phải vật được sở hữu."] };
  if (t.includes("đại từ sở hữu")) return { formula: ["I → mine; you → yours; he → his; she → hers; we → ours; they → theirs", "Possessive pronoun đứng độc lập, thay cho tính từ sở hữu + danh từ", "This book is mine. / Their office is larger than ours."], notes: ["Không đặt danh từ ngay sau đại từ sở hữu.", "Its hiếm khi được dùng như đại từ sở hữu độc lập.", "Phân biệt your (cần danh từ) và yours (đứng độc lập)."] };
  if (t.includes("đại từ phản thân")) return { formula: ["myself, yourself, himself, herself, itself, ourselves, yourselves, themselves", "S + V + reflexive pronoun: tự làm cho mình", "by + reflexive pronoun: tự mình/không có trợ giúp", "the + noun + itself: chính bản thân vật/người đó"], notes: ["Dùng khi chủ ngữ và tân ngữ cùng chỉ một đối tượng.", "Dùng để nhấn mạnh: I did it myself.", "Không dùng đại từ phản thân thay cho đại từ nhân xưng thông thường."] };
  if (t.includes("đại từ bất định")) return { formula: ["some-: someone, somebody, something, somewhere", "any-: anyone, anybody, anything, anywhere", "no-: nobody, no one, nothing, nowhere", "every-: everyone, everybody, everything, everywhere"], notes: ["Đại từ someone/everyone/nobody thường đi với động từ số ít.", "Some- thường trong câu khẳng định; any- trong câu hỏi/phủ định và nghĩa bất kỳ.", "Đại từ bất định có thể làm chủ ngữ hoặc tân ngữ; không thêm danh từ ngay sau nó."] };
  if (t.includes("lượng từ")) return { formula: ["many/few/a few/fewer + danh từ đếm được số nhiều", "much/little/a little/less + danh từ không đếm được", "a lot of/lots of/plenty of + cả hai loại danh từ", "each/every + danh từ đếm được số ít"], notes: ["Few mang sắc thái gần như không đủ; a few là có một vài.", "Little mang sắc thái gần như không đủ; a little là có một ít.", "Much thường gặp trong câu phủ định/nghi vấn; many dùng cho số lượng đếm được."] };
  if (t.includes("đại từ nhân xưng")) return { formula: ["Subject: I, you, he, she, it, we, they", "Object: me, you, him, her, it, us, them", "Possessive adjective: my, your, his, her, its, our, their", "Possessive pronoun: mine, yours, his, hers, ours, theirs"], notes: ["Dùng subject pronoun trước động từ làm chủ ngữ.", "Dùng object pronoun sau động từ hoặc giới từ.", "Đối chiếu bảng đại từ để không nhầm she/her/hers hoặc they/them/theirs."] };
  if (t.includes("sở hữu cách")) return { formula: ["Người/vật số ít: N + 's", "Danh từ số nhiều tận cùng -s: N + '", "Số nhiều bất quy tắc: children's books", "Sở hữu chung: Lan and Minh's house; sở hữu riêng: Lan's and Minh's books"], notes: ["Dùng 's thường cho người, động vật, thời gian và tổ chức.", "Of-phrase thường tự nhiên với đồ vật hoặc quan hệ dài.", "Phân biệt its (sở hữu) với it's (it is/it has)."] };
  if (t.includes("danh từ đếm được")) return { formula: ["Countable: a/an + singular noun; plural noun có thể thêm -s/-es", "Uncountable: không dùng a/an và thường không có dạng số nhiều", "Định lượng: a piece of advice, a bottle of water, two items of information"], notes: ["Advice, information, furniture, luggage, equipment thường không đếm được.", "Một số danh từ thay đổi nghĩa khi đếm được/không đếm được: paper, chicken, experience.", "Dùng many/few với danh từ đếm được; much/little với danh từ không đếm được."] };
  if (t.includes("trạng từ chỉ tần suất")) return { formula: ["always > usually > often > sometimes > occasionally > rarely/seldom > hardly ever > never", "Động từ thường: S + frequency adverb + V", "To be: S + be + frequency adverb + complement", "Trợ động từ: S + auxiliary + frequency adverb + main verb"], notes: ["Vị trí phụ thuộc loại động từ.", "Sometimes/usually cũng có thể đứng đầu hoặc cuối câu để nhấn mạnh.", "Never/hardly ever đã mang nghĩa phủ định, không thêm don't trong câu chuẩn."] };
  if (t.includes("to v hay v-ing") || t.includes("danh động từ")) return { formula: ["V + V-ing: enjoy, avoid, finish, mind, suggest…", "V + to-V: want, decide, hope, plan, promise…", "V + O + to-V: ask, tell, encourage, advise…", "V + bare infinitive: modal verbs; make/let + O + V"], notes: ["Stop doing = dừng việc đang làm; stop to do = dừng lại để làm việc khác.", "Remember/forget doing = nhớ/quên việc đã làm; remember/forget to do = nhớ/quên phải làm.", "Try doing = thử một cách; try to do = cố gắng thực hiện."] };
  if (t.includes("trật tự tính từ")) return { formula: ["Opinion → Size → Age → Shape → Colour → Origin → Material → Purpose → Noun", "Ví dụ: a beautiful small old round Italian wooden dining table"], notes: ["Đây là trật tự tham khảo, không cần dùng đủ mọi nhóm trong một cụm.", "Tính từ mục đích đứng sát danh từ nhất.", "Các tính từ cùng vai trò có thể nối bằng and hoặc dấu phẩy tuỳ quan hệ."] };
  if (t.includes("từ loại") || t.includes("word form")) return { formula: ["Noun: người/vật/khái niệm; thường làm chủ ngữ/tân ngữ", "Verb: hành động/trạng thái; làm vị ngữ", "Adjective: bổ nghĩa danh từ hoặc đứng sau linking verb", "Adverb: bổ nghĩa động từ, tính từ, trạng từ hoặc cả câu"], notes: ["Xác định vị trí và chức năng chỗ trống trước khi chọn hậu tố.", "Hậu tố chỉ là gợi ý; cùng một từ có thể có nhiều từ loại.", "Kiểm tra cả số ít/số nhiều, thì và dạng phủ định sau khi chọn từ."] };
  if (t.includes("danh từ")) return { formula: ["Noun phrase: determiner + (adjective) + noun + modifier", "Số nhiều: thường thêm -s/-es; có nhóm bất quy tắc", "Sở hữu: noun + 's hoặc plural noun + '"], notes: ["Information, advice, furniture, equipment thường không đếm được.", "Danh từ đếm được số ít thường cần từ hạn định.", "Danh từ có thể làm chủ ngữ, tân ngữ hoặc bổ ngữ."] };
  if (t.includes("tính từ") && !t.includes("trật tự")) return { formula: ["Trước danh từ: an interesting book", "Sau linking verb: The book is interesting.", "-ed thường chỉ cảm xúc người trải nghiệm; -ing chỉ đặc điểm gây cảm xúc"], notes: ["Tính từ không biến đổi theo số nhiều của danh từ.", "Phân biệt adjective và adverb sau động từ: look carefully (hành động) / look careful (trạng thái, nghĩa khác)."] };
  if (t.includes("trạng từ")) return { formula: ["Adverb thường có dạng adjective + -ly, nhưng có ngoại lệ", "Tần suất: trước động từ thường, sau be", "Manner: thường sau động từ hoặc tân ngữ", "Degree: very + adj/adv; too/enough theo cấu trúc riêng"], notes: ["Good là tính từ; well thường là trạng từ.", "Fast, hard, late có thể vừa là tính từ vừa là trạng từ.", "Không phải từ kết thúc -ly nào cũng là trạng từ: friendly là tính từ."] };
  if (t.includes("liên từ")) return { formula: ["Đẳng lập: and, but, or, so, yet", "Phụ thuộc: because, although, if, when, while, unless", "Cặp tương quan: either…or, neither…nor, both…and, not only…but also"], notes: ["Không nối hai mệnh đề độc lập chỉ bằng dấu phẩy.", "Giữ cấu trúc song song ở hai vế của liên từ cặp.", "Phân biệt although + mệnh đề với despite + cụm danh từ/V-ing."] };
  if (t.includes("đại từ") || t.includes("sở hữu cách")) return { formula: ["Chủ ngữ: I, you, he, she, it, we, they", "Tân ngữ: me, you, him, her, it, us, them", "Tính từ sở hữu + noun: my book; đại từ sở hữu đứng độc lập: mine", "Phản thân: myself, yourself…; bất định: someone, anything…"], notes: ["Chọn dạng theo chức năng trong câu, không theo vị trí tiếng Việt.", "Its (sở hữu) không có dấu nháy; it's = it is/it has.", "Đại từ phải thống nhất với danh từ được thay thế về số và nghĩa."] };
  if (t.includes("tân ngữ")) return { formula: ["S + V + direct object", "S + V + indirect object + direct object", "S + V + direct object + to/for + indirect object"], notes: ["Tân ngữ trực tiếp nhận tác động; tân ngữ gián tiếp thường là người nhận.", "Sau giới từ dùng đại từ tân ngữ: for me, with him.", "Không phải mọi động từ đều cần tân ngữ."] };
  if (t.includes("cụm danh từ")) return { formula: ["Determiner + (adjective) + head noun + post-modifier", "a very useful English grammar book", "the students in my class"], notes: ["Danh từ chính quyết định số của cả cụm.", "Tính từ thường đứng trước danh từ; cụm giới từ/mệnh đề quan hệ thường đứng sau."] };
  if (t.includes("to be")) return { formula: ["Hiện tại: am / is / are", "Quá khứ: was / were", "Phân từ: been; V-ing: being", "Be + adjective/noun/place; be + V3 trong bị động"], notes: ["Be là động từ chính trong câu mô tả trạng thái, nghề nghiệp, đặc điểm, vị trí.", "Không dùng do/does để hỏi câu có be; đảo be lên trước chủ ngữ."] };
  if (t.includes("hoà hợp") || t.includes("hòa hợp")) return { formula: ["Số ít + V số ít; số nhiều + V số nhiều", "each/every/everyone + V số ít", "A and B + V số nhiều (trừ khi chỉ một đơn vị/khái niệm)", "either…or / neither…nor: thường chia theo chủ ngữ gần nhất"], notes: ["Tìm danh từ chính của chủ ngữ; bỏ qua cụm giới từ chen giữa.", "There is/are: chia theo danh từ theo sau.", "The number of + plural noun thường là số ít; a number of + plural noun là số nhiều."] };
  if (t.includes("viết lại câu")) return { formula: ["Giữ nguyên chủ ngữ, thời gian, phủ định và mức độ chắc chắn khi đổi cấu trúc.", "Các cặp thường gặp: active ↔ passive; direct ↔ reported; because ↔ because of; although ↔ despite; too ↔ enough.", "So sánh, điều kiện, wish và mệnh đề quan hệ cũng thường xuất hiện."], notes: ["Không đổi từ đơn lẻ nếu làm thay đổi sắc thái nghĩa.", "Kiểm tra số lượng từ và dạng động từ sau khi viết lại.", "Đọc lại cả câu mới để bảo đảm chủ thể và mốc thời gian không bị thay đổi."] };
  return { formula: [topic.detail, "Xác định chủ ngữ, động từ chính và thành phần mà cấu trúc này bổ nghĩa.", "Dùng mẫu câu trong ngữ cảnh hoàn chỉnh, không học công thức tách rời."], notes: ["Kiểm tra dạng động từ theo chủ ngữ và thì.", "Chú ý từ đứng trước/sau chỗ trống để chọn đúng cấu trúc.", "Đọc lại câu sau khi điền để bảo đảm nghĩa tự nhiên và logic."] };
}

function getLessonSections(topic: Topic): LessonSection[] {
  const { formula, notes } = getFormula(topic);
  const t = topic.title.toLowerCase();
  let examples = [
    { en: topic.example || "The students practise English every day.", vi: topic.translation || "Các học sinh luyện tiếng Anh mỗi ngày.", note: "Đọc cả câu để nhận diện cấu trúc trong ngữ cảnh." },
    { en: "She checks the information before sending the email.", vi: "Cô ấy kiểm tra thông tin trước khi gửi email.", note: "Ví dụ bổ sung trong ngữ cảnh học tập và công việc." },
    { en: "We have reviewed the lesson carefully.", vi: "Chúng tôi đã ôn bài học một cách cẩn thận.", note: "Quan sát vai trò của động từ và trạng từ trong câu." }
  ];
  if (t.includes("bị động")) examples = [
    { en: "The report is checked every morning.", vi: "Báo cáo được kiểm tra mỗi buổi sáng.", note: "Hiện tại đơn bị động: is + V3." },
    { en: "The documents were signed yesterday.", vi: "Các tài liệu đã được ký ngày hôm qua.", note: "Quá khứ đơn bị động: were + V3." },
    { en: "The new system will be installed next week.", vi: "Hệ thống mới sẽ được cài đặt vào tuần tới.", note: "Tương lai đơn bị động: will be + V3." }
  ];
  else if (t.includes("điều kiện")) examples = [
    { en: "If you study regularly, you will make progress.", vi: "Nếu bạn học đều đặn, bạn sẽ tiến bộ.", note: "Điều kiện loại 1: khả năng có thật." },
    { en: "If I had more time, I would learn another language.", vi: "Nếu có nhiều thời gian hơn, tôi sẽ học thêm một ngôn ngữ.", note: "Điều kiện loại 2: giả định trái với hiện tại." },
    { en: "If she had left earlier, she would have caught the bus.", vi: "Nếu cô ấy rời đi sớm hơn, cô ấy đã bắt kịp xe buýt.", note: "Điều kiện loại 3: giả định trái với quá khứ." }
  ];
  else if (t.includes("so sánh")) examples = [
    { en: "This exercise is easier than the previous one.", vi: "Bài tập này dễ hơn bài trước.", note: "So sánh hai đối tượng." },
    { en: "She is the most careful person in the team.", vi: "Cô ấy là người cẩn thận nhất trong nhóm.", note: "So sánh nhất trong một nhóm." },
    { en: "My result is as good as yours.", vi: "Kết quả của tôi tốt bằng kết quả của bạn.", note: "So sánh bằng với as…as." }
  ];
  else if (t.includes("hiện tại tiếp diễn")) examples = [
    { en: "She is preparing a presentation now.", vi: "Cô ấy đang chuẩn bị bài thuyết trình lúc này.", note: "am/is/are + V-ing diễn tả hành động đang diễn ra." },
    { en: "We are staying with our relatives this week.", vi: "Tuần này chúng tôi đang ở cùng người thân.", note: "Tình huống tạm thời trong giai đoạn hiện tại." },
    { en: "The weather is getting colder.", vi: "Thời tiết đang trở lạnh.", note: "Một sự thay đổi đang diễn ra." }
  ];
  else if (t.includes("hiện tại hoàn thành tiếp diễn")) examples = [
    { en: "I have been studying English for two years.", vi: "Tôi đã học tiếng Anh được hai năm.", note: "Nhấn mạnh quá trình và thời lượng kéo dài đến hiện tại." },
    { en: "She has been working here since 2022.", vi: "Cô ấy đã làm việc ở đây từ năm 2022.", note: "Since + mốc bắt đầu." },
    { en: "It has been raining all morning.", vi: "Trời đã mưa suốt cả buổi sáng.", note: "Hoạt động kéo dài, có thể còn tiếp diễn." }
  ];
  else if (t.includes("hiện tại hoàn thành")) examples = [
    { en: "I have finished the report.", vi: "Tôi đã hoàn thành báo cáo.", note: "Kết quả hiện tại: báo cáo đã xong." },
    { en: "She has visited Singapore twice.", vi: "Cô ấy đã đến Singapore hai lần.", note: "Trải nghiệm tính đến hiện tại." },
    { en: "We have known each other since 2018.", vi: "Chúng tôi đã quen nhau từ năm 2018.", note: "Trạng thái bắt đầu trong quá khứ và còn đúng." }
  ];
  else if (t.includes("quá khứ hoàn thành tiếp diễn")) examples = [
    { en: "They had been waiting for an hour when the bus arrived.", vi: "Họ đã chờ một tiếng khi xe buýt đến.", note: "Nhấn mạnh thời lượng trước mốc quá khứ." },
    { en: "She was tired because she had been working all night.", vi: "Cô ấy mệt vì đã làm việc suốt đêm.", note: "Quá trình trước một kết quả trong quá khứ." },
    { en: "How long had you been living there before you moved?", vi: "Bạn đã sống ở đó bao lâu trước khi chuyển đi?", note: "Hỏi thời lượng trước một mốc quá khứ." }
  ];
  else if (t.includes("quá khứ hoàn thành")) examples = [
    { en: "The train had left before we reached the station.", vi: "Tàu đã rời đi trước khi chúng tôi đến ga.", note: "Hành động rời đi xảy ra trước một mốc quá khứ khác." },
    { en: "She had never flown before that trip.", vi: "Cô ấy chưa từng đi máy bay trước chuyến đi đó.", note: "Trải nghiệm tính đến một thời điểm quá khứ." },
    { en: "After they had signed the contract, they celebrated.", vi: "Sau khi ký hợp đồng, họ đã ăn mừng.", note: "Past perfect làm rõ trình tự sự việc." }
  ];
  else if (t.includes("quá khứ tiếp diễn")) examples = [
    { en: "I was reading when the phone rang.", vi: "Tôi đang đọc sách thì điện thoại reo.", note: "Hành động đang diễn ra bị một hành động khác xen vào." },
    { en: "They were having dinner at eight last night.", vi: "Tối qua lúc tám giờ họ đang ăn tối.", note: "Hành động tại một thời điểm quá khứ." },
    { en: "While I was cooking, my brother was setting the table.", vi: "Trong khi tôi nấu ăn, em trai tôi đang dọn bàn.", note: "Hai hành động song song." }
  ];
  else if (t.includes("quá khứ đơn")) examples = [
    { en: "We visited Da Nang last summer.", vi: "Chúng tôi đã đến Đà Nẵng vào mùa hè năm ngoái.", note: "Mốc quá khứ đã kết thúc." },
    { en: "She did not attend the meeting yesterday.", vi: "Hôm qua cô ấy không tham dự cuộc họp.", note: "did not + động từ nguyên mẫu." },
    { en: "Did you receive my email?", vi: "Bạn đã nhận được email của tôi chưa?", note: "Did đứng trước chủ ngữ; động từ về nguyên mẫu." }
  ];
  else if (t.includes("tương lai")) examples = [
    { en: "I will call you after the meeting.", vi: "Tôi sẽ gọi bạn sau cuộc họp.", note: "Will + V nguyên mẫu." },
    { en: "Look at those clouds. It is going to rain.", vi: "Nhìn những đám mây kia kìa. Trời sắp mưa.", note: "Dự đoán có căn cứ hiện tại." },
    { en: "By Friday, we will have completed the project.", vi: "Đến thứ Sáu, chúng tôi sẽ hoàn thành dự án.", note: "Hoàn tất trước một mốc tương lai." }
  ];
  else if (t.includes("mệnh đề quan hệ") || t.includes("đại từ quan hệ")) examples = [
    { en: "The woman who lives next door is a doctor.", vi: "Người phụ nữ sống cạnh nhà là bác sĩ.", note: "Who làm chủ ngữ trong mệnh đề quan hệ chỉ người." },
    { en: "The laptop that I bought is very fast.", vi: "Chiếc máy tính xách tay mà tôi mua chạy rất nhanh.", note: "That làm tân ngữ trong mệnh đề xác định." },
    { en: "This is the office where my mother works.", vi: "Đây là văn phòng nơi mẹ tôi làm việc.", note: "Where thay cho cụm chỉ nơi chốn." }
  ];
  else if (t.includes("gián tiếp")) examples = [
    { en: "He said that he was tired.", vi: "Anh ấy nói rằng anh ấy mệt.", note: "Câu kể gián tiếp, đổi đại từ và lùi thì theo ngữ cảnh." },
    { en: "She asked me where I lived.", vi: "Cô ấy hỏi tôi sống ở đâu.", note: "Câu hỏi Wh dùng trật tự câu kể." },
    { en: "The teacher told us to open our books.", vi: "Giáo viên bảo chúng tôi mở sách.", note: "Tell + người nghe + to-V." }
  ];
  else if (t.includes("câu hỏi đuôi")) examples = [
    { en: "You are ready, aren't you?", vi: "Bạn đã sẵn sàng rồi, phải không?", note: "Mệnh đề khẳng định, đuôi phủ định." },
    { en: "She doesn't drive, does she?", vi: "Cô ấy không lái xe, đúng không?", note: "Mệnh đề phủ định, đuôi khẳng định." },
    { en: "Let's start, shall we?", vi: "Chúng ta bắt đầu nhé?", note: "Let's thường đi với shall we?" }
  ];
  else if (t.includes("wish")) examples = [
    { en: "I wish I were taller.", vi: "Tôi ước mình cao hơn.", note: "Ước trái với thực tế hiện tại." },
    { en: "She wishes she had studied harder.", vi: "Cô ấy ước mình đã học chăm hơn.", note: "Tiếc nuối về quá khứ." },
    { en: "I wish it would stop raining.", vi: "Tôi mong trời ngừng mưa.", note: "Mong muốn sự việc thay đổi." }
  ];
  else if (t.includes("mệnh đề danh từ")) examples = [
    { en: "I believe that she is honest.", vi: "Tôi tin rằng cô ấy trung thực.", note: "That-clause làm tân ngữ của believe." },
    { en: "What he said surprised everyone.", vi: "Điều anh ấy nói khiến mọi người ngạc nhiên.", note: "Mệnh đề Wh làm chủ ngữ." },
    { en: "We do not know whether the shop is open.", vi: "Chúng tôi không biết liệu cửa hàng có mở cửa không.", note: "Whether giới thiệu nội dung chưa rõ." }
  ];
  else if (t.includes("danh từ đếm được")) examples = [
    { en: "We need some information about the course.", vi: "Chúng tôi cần một vài thông tin về khoá học.", note: "Information không đếm được; không dùng informations." },
    { en: "She bought three apples.", vi: "Cô ấy mua ba quả táo.", note: "Apple là danh từ đếm được, có dạng số nhiều." },
    { en: "Can I have a piece of advice?", vi: "Tôi có thể xin một lời khuyên không?", note: "Dùng đơn vị piece để đếm advice." }
  ];
  else if (t.includes("danh từ")) examples = [
    { en: "Honesty is important in every relationship.", vi: "Sự trung thực rất quan trọng trong mọi mối quan hệ.", note: "Honesty là danh từ trừu tượng làm chủ ngữ." },
    { en: "The children are playing outside.", vi: "Những đứa trẻ đang chơi bên ngoài.", note: "Children là dạng số nhiều bất quy tắc của child." },
    { en: "Her manager approved the proposal.", vi: "Quản lý của cô ấy đã phê duyệt đề xuất.", note: "Manager và proposal là danh từ trong câu." }
  ];
  else if (t.includes("tính từ") && !t.includes("trật tự")) examples = [
    { en: "The new office is spacious and bright.", vi: "Văn phòng mới rộng rãi và sáng sủa.", note: "Spacious và bright đứng sau be để mô tả chủ ngữ." },
    { en: "It was an interesting meeting.", vi: "Đó là một cuộc họp thú vị.", note: "Interesting đứng trước danh từ meeting." },
    { en: "I am interested in this position.", vi: "Tôi quan tâm đến vị trí này.", note: "Interested mô tả cảm nhận của người." }
  ];
  else if (t.includes("trạng từ chỉ tần suất")) examples = [
    { en: "I usually review my notes after class.", vi: "Tôi thường xem lại ghi chú sau giờ học.", note: "Usually đứng trước động từ thường." },
    { en: "She is always punctual.", vi: "Cô ấy luôn đúng giờ.", note: "Always đứng sau động từ be." },
    { en: "They have never visited Japan.", vi: "Họ chưa bao giờ đến Nhật Bản.", note: "Never đứng sau trợ động từ have." }
  ];
  else if (t.includes("trạng từ")) examples = [
    { en: "He speaks English fluently.", vi: "Anh ấy nói tiếng Anh trôi chảy.", note: "Fluently bổ nghĩa cho động từ speaks." },
    { en: "The test was surprisingly easy.", vi: "Bài kiểm tra dễ một cách đáng ngạc nhiên.", note: "Surprisingly bổ nghĩa cho tính từ easy." },
    { en: "Fortunately, nobody was injured.", vi: "May mắn là không ai bị thương.", note: "Fortunately bổ nghĩa cho toàn câu." }
  ];
  else if (t.includes("liên từ")) examples = [
    { en: "I stayed home because it was raining.", vi: "Tôi ở nhà vì trời đang mưa.", note: "Because nối nguyên nhân với mệnh đề chính." },
    { en: "Although she was tired, she finished the task.", vi: "Mặc dù mệt, cô ấy vẫn hoàn thành công việc.", note: "Although mở đầu mệnh đề nhượng bộ." },
    { en: "You can take a taxi or walk to the station.", vi: "Bạn có thể đi taxi hoặc đi bộ đến nhà ga.", note: "Or nối hai lựa chọn song song." }
  ];
  else if (t.includes("đại từ") || t.includes("tính từ sở hữu") || t.includes("sở hữu cách")) examples = [
    { en: "She gave me her phone number.", vi: "Cô ấy đưa tôi số điện thoại của cô ấy.", note: "She là chủ ngữ; me là tân ngữ; her là tính từ sở hữu." },
    { en: "This seat is ours.", vi: "Chỗ ngồi này là của chúng tôi.", note: "Ours là đại từ sở hữu đứng độc lập." },
    { en: "The children's room is upstairs.", vi: "Phòng của bọn trẻ ở tầng trên.", note: "Children's là sở hữu cách của danh từ số nhiều bất quy tắc." }
  ];
  else if (t.includes("tân ngữ")) examples = [
    { en: "The bank sent the customer a confirmation email.", vi: "Ngân hàng gửi cho khách hàng một email xác nhận.", note: "The customer là tân ngữ gián tiếp; a confirmation email là tân ngữ trực tiếp." },
    { en: "She gave it to me.", vi: "Cô ấy đưa nó cho tôi.", note: "It là tân ngữ trực tiếp; me là tân ngữ của giới từ to." },
    { en: "We discussed the proposal.", vi: "Chúng tôi đã thảo luận đề xuất.", note: "The proposal là tân ngữ trực tiếp." }
  ];
  else if (t.includes("cụm danh từ")) examples = [
    { en: "The three experienced sales managers attended the meeting.", vi: "Ba quản lý bán hàng giàu kinh nghiệm đã tham dự cuộc họp.", note: "Cụm danh từ có từ hạn định, số lượng, tính từ và danh từ chính." },
    { en: "A cup of hot tea is on the table.", vi: "Một tách trà nóng ở trên bàn.", note: "Of-phrase bổ nghĩa cho danh từ chính cup." },
    { en: "The book on the desk belongs to me.", vi: "Quyển sách trên bàn là của tôi.", note: "Cụm giới từ on the desk bổ nghĩa cho book." }
  ];
  else if (t.includes("to be")) examples = [
    { en: "I am a bank employee.", vi: "Tôi là nhân viên ngân hàng.", note: "Am nối chủ ngữ với danh từ chỉ nghề nghiệp." },
    { en: "The documents were ready yesterday.", vi: "Các tài liệu đã sẵn sàng vào hôm qua.", note: "Were là dạng quá khứ của be cho chủ ngữ số nhiều." },
    { en: "Is your office near the station?", vi: "Văn phòng của bạn có gần nhà ga không?", note: "Đảo is lên trước chủ ngữ để tạo câu hỏi." }
  ];
  else if (t.includes("phrasal verb")) examples = [
    { en: "Please turn off the lights before leaving.", vi: "Vui lòng tắt đèn trước khi rời đi.", note: "Turn off = tắt; cụm có thể tách." },
    { en: "I look after my younger sister.", vi: "Tôi chăm sóc em gái mình.", note: "Look after = chăm sóc; không tách." },
    { en: "She gave up smoking last year.", vi: "Cô ấy đã bỏ hút thuốc năm ngoái.", note: "Give up + V-ing = từ bỏ một thói quen." }
  ];
  else if (t.includes("linking verb")) examples = [
    { en: "The soup smells delicious.", vi: "Món súp có mùi thơm ngon.", note: "Smells là linking verb, theo sau là tính từ delicious." },
    { en: "He became a doctor.", vi: "Anh ấy đã trở thành bác sĩ.", note: "Became nối chủ ngữ với danh từ bổ ngữ." },
    { en: "You look tired today.", vi: "Hôm nay trông bạn có vẻ mệt.", note: "Look mang nghĩa trạng thái, theo sau là tính từ." }
  ];
  else if (t.includes("mạo từ")) examples = [
    { en: "I bought a notebook and an umbrella.", vi: "Tôi đã mua một quyển sổ và một chiếc ô.", note: "A/an phụ thuộc vào âm đầu của từ kế tiếp." },
    { en: "The notebook is on the desk.", vi: "Quyển sổ nằm trên bàn.", note: "The chỉ đối tượng đã xác định trong ngữ cảnh." },
    { en: "Water is essential for life.", vi: "Nước rất cần thiết cho sự sống.", note: "Không dùng mạo từ khi nói chung về danh từ không đếm được." }
  ];
  else if (t.includes("modal") || t.includes("khuyết thiếu")) examples = [
    { en: "You should back up your files regularly.", vi: "Bạn nên sao lưu tệp thường xuyên.", note: "Should dùng để đưa lời khuyên." },
    { en: "Employees must wear their ID cards.", vi: "Nhân viên phải đeo thẻ nhận dạng.", note: "Must diễn tả nghĩa vụ mạnh." },
    { en: "She can speak three languages.", vi: "Cô ấy có thể nói ba ngôn ngữ.", note: "Can diễn tả khả năng." }
  ];
  else if (t.includes("giới từ") || t.includes("in, on, at")) examples = [
    { en: "The meeting starts at 8 a.m. on Monday.", vi: "Cuộc họp bắt đầu lúc 8 giờ sáng thứ Hai.", note: "At + giờ; on + ngày/thứ." },
    { en: "My birthday is in October.", vi: "Sinh nhật tôi vào tháng Mười.", note: "In + tháng." },
    { en: "She is interested in finance.", vi: "Cô ấy quan tâm đến lĩnh vực tài chính.", note: "Interested in là cụm cố định." }
  ];
  else if (t.includes("danh động từ") || t.includes("to v hay v-ing")) examples = [
    { en: "I enjoy learning new skills.", vi: "Tôi thích học những kỹ năng mới.", note: "Enjoy + V-ing." },
    { en: "They decided to move to another city.", vi: "Họ quyết định chuyển đến thành phố khác.", note: "Decide + to-V." },
    { en: "Remember to lock the door.", vi: "Hãy nhớ khoá cửa.", note: "Remember to do = nhớ việc cần làm." }
  ];
  else if (t.includes("từ loại") || t.includes("word form")) examples = [
    { en: "She is a careful driver.", vi: "Cô ấy là một người lái xe cẩn thận.", note: "Careful là tính từ bổ nghĩa cho danh từ driver." },
    { en: "She drives carefully.", vi: "Cô ấy lái xe một cách cẩn thận.", note: "Carefully là trạng từ bổ nghĩa cho drives." },
    { en: "Their decision was successful.", vi: "Quyết định của họ đã thành công.", note: "Successful là tính từ sau linking verb was." }
  ];
  else if (t.includes("trật tự tính từ")) examples = [
    { en: "She bought a beautiful small Italian leather bag.", vi: "Cô ấy mua một chiếc túi da Ý nhỏ xinh.", note: "Opinion → size → origin → material → noun." },
    { en: "He lives in an old stone house.", vi: "Anh ấy sống trong một ngôi nhà đá cũ.", note: "Age đứng trước material." },
    { en: "They ordered a large round wooden table.", vi: "Họ đặt một chiếc bàn gỗ lớn hình tròn.", note: "Size → shape → material → noun." }
  ];
  else if (t.includes("hoà hợp") || t.includes("hòa hợp")) examples = [
    { en: "Each student has an ID card.", vi: "Mỗi học sinh đều có một thẻ học sinh.", note: "Each + danh từ số ít đi với động từ số ít." },
    { en: "The manager, together with her assistants, is attending the meeting.", vi: "Người quản lý cùng các trợ lý đang tham dự cuộc họp.", note: "Together with không làm chủ ngữ chính thành số nhiều." },
    { en: "Either the director or the employees are responsible.", vi: "Hoặc giám đốc hoặc các nhân viên chịu trách nhiệm.", note: "Động từ hoà hợp với chủ ngữ gần nhất." }
  ];
  const tableRows = formula.map((line, i) => [String(i + 1).padStart(2, "0"), line]);
  return [
    { title: "1. Tổng quan và mục đích sử dụng", paragraphs: [topic.detail, `Chủ điểm “${topic.title}” cần được hiểu trong mối quan hệ với toàn bộ câu: ai/cái gì là chủ thể, hành động hoặc trạng thái được diễn đạt ra sao, và thông tin thời gian hay quan hệ logic nằm ở đâu. Khi làm bài, hãy xác định ý nghĩa trước rồi mới chọn công thức.`, `Phần dưới đây triển khai chủ điểm theo trình tự: nhận diện cấu trúc, áp dụng công thức, đọc ví dụ, tránh lỗi và tự kiểm tra. Đây là nội dung học được biên soạn mới cho ATI, bám theo phạm vi kiến thức và thứ tự chủ điểm của thư viện tham khảo.`] },
    { title: "2. Công thức và cấu trúc cần nhớ", paragraphs: ["Các mẫu sau là khung cốt lõi. S là chủ ngữ; V là động từ nguyên mẫu; V2 là quá khứ; V3 là phân từ quá khứ; O là tân ngữ; N là danh từ; Adj là tính từ; Adv là trạng từ."], table: { head: ["STT", "Cấu trúc"], rows: tableRows } },
    { title: "3. Cách dùng và lưu ý quan trọng", paragraphs: ["Không áp dụng công thức chỉ dựa vào một từ khóa đơn lẻ. Một dấu hiệu như tomorrow, since, every day hay by the time cần được đọc cùng ngữ cảnh và quan hệ thời gian của các mệnh đề.", "Khi phân tích câu, thực hiện lần lượt: (1) tìm chủ ngữ chính; (2) xác định động từ chính và trợ động từ; (3) xác định thì hoặc quan hệ ngữ pháp; (4) kiểm tra dạng động từ theo chủ ngữ; (5) đọc lại nghĩa tiếng Việt để bảo đảm câu tự nhiên."], bullets: notes },
    { title: "4. Ví dụ Anh – Việt có phân tích", paragraphs: ["Đọc câu tiếng Anh trước, tự xác định cấu trúc, sau đó đối chiếu bản dịch và ghi chú."], examples },
    { title: "5. Lỗi thường gặp và cách sửa", paragraphs: ["Các lỗi dưới đây là những dạng dễ mắc khi áp dụng quy tắc vào câu thực tế. Hãy chú ý phần nguyên nhân, không chỉ ghi nhớ đáp án đúng."], bullets: ["Chọn cấu trúc chỉ vì thấy một từ khóa mà không đọc toàn câu.", "Chia động từ theo danh từ đứng gần nhất thay vì chủ ngữ chính.", "Dùng đồng thời hai dấu hiệu của cùng một cấu trúc (ví dụ more + tính từ-er).", "Giữ nguyên trật tự tiếng Việt khi chuyển sang tiếng Anh.", "Quên kiểm tra số ít/số nhiều, trợ động từ hoặc dạng V3/V-ing.", ...notes.slice(0, 2)] },
    { title: "6. Mẹo vận dụng trong bài kiểm tra", paragraphs: ["Với câu trắc nghiệm, hãy che các phương án và tự dự đoán loại cấu trúc cần điền trước khi xem đáp án. Với bài viết lại câu, gạch chân phần nghĩa bắt buộc phải giữ nguyên: chủ thể, thời gian, phủ định, mức độ chắc chắn và quan hệ nguyên nhân/kết quả.", "Sau khi hoàn thành, đọc lại cả câu. Một đáp án đúng về hình thức nhưng sai nghĩa hoặc không tự nhiên vẫn chưa phải đáp án tốt."], bullets: ["Gạch chân chủ ngữ và động từ trước khi chọn đáp án.", "Khoanh vùng cụm thời gian, giới từ hoặc liên từ có ảnh hưởng đến cấu trúc.", "Loại đáp án sai dạng động từ trước, rồi mới so sánh nghĩa.", "Ghi lại lỗi mình mắc để ôn đúng chủ điểm đó lần sau."] }
  ];
}

function getPassiveSections(): LessonSection[] {
  return [
    { title: "1. Bản chất và khi nào dùng câu bị động", paragraphs: [
      "Câu chủ động (Active Voice) tập trung vào người/vật thực hiện hành động. Câu bị động (Passive Voice) tập trung vào người/vật nhận tác động hoặc kết quả của hành động. Vì vậy, không phải cứ dịch tiếng Việt có chữ ‘được’ hoặc ‘bị’ là phải dùng bị động; hãy xem đối tượng nào đang được nhấn mạnh.",
      "Dùng bị động khi không biết ai thực hiện, người thực hiện không quan trọng, đã rõ từ ngữ cảnh, hoặc muốn nhấn mạnh quy trình/kết quả. Văn phong học thuật, thông báo, tin tức và mô tả quy trình thường dùng bị động. Nếu người thực hiện là thông tin quan trọng, có thể giữ lại bằng by + tác nhân.",
      "Ví dụ: ‘Someone stole my bike’ có thể đổi thành ‘My bike was stolen’. Người lấy xe không rõ hoặc không quan trọng nên không cần thêm by someone. Ngược lại, ‘The novel was written by George Orwell’ giữ by-phrase vì tác giả là thông tin đáng chú ý."
    ], table: { head: ["Chủ động", "Bị động", "Trọng tâm"], rows: [
      ["Tom broke the window.", "The window was broken (by Tom).", "Nhấn vào cửa sổ bị vỡ."],
      ["People speak English worldwide.", "English is spoken worldwide.", "Không cần nêu người nói."],
      ["The team has completed the project.", "The project has been completed.", "Nhấn kết quả dự án đã hoàn thành."]
    ] } },
    { title: "2. Công thức câu bị động theo 12 thì", paragraphs: [
      "Nguyên tắc quan trọng nhất: xác định thì của câu chủ động trước, sau đó chuyển đúng dạng be tương ứng sang bị động. V3 của động từ mang nghĩa chính không thay đổi. Chủ ngữ mới là số ít hay số nhiều sẽ quyết định dạng be ở những thì có chia theo chủ ngữ.",
      "Một số dạng tiếp diễn hoàn thành có thể tạo được về mặt cấu trúc nhưng rất hiếm trong giao tiếp và văn viết tự nhiên. Đặc biệt, các chuỗi have been being + V3 và had been being + V3 thường được diễn đạt lại bằng câu chủ động để câu gọn, rõ nghĩa."
    ], table: { head: ["Thì", "Công thức bị động", "Ví dụ"], rows: [
      ["Hiện tại đơn", "am/is/are + V3", "The room is cleaned every day."],
      ["Hiện tại tiếp diễn", "am/is/are + being + V3", "The room is being cleaned now."],
      ["Hiện tại hoàn thành", "have/has + been + V3", "The room has been cleaned."],
      ["Hiện tại hoàn thành tiếp diễn", "have/has + been being + V3 (rất hiếm)", "Thường viết lại bằng chủ động để nhấn quá trình."],
      ["Quá khứ đơn", "was/were + V3", "The house was built in 1990."],
      ["Quá khứ tiếp diễn", "was/were + being + V3", "The bridge was being repaired."],
      ["Quá khứ hoàn thành", "had + been + V3", "The work had been finished before noon."],
      ["Quá khứ hoàn thành tiếp diễn", "had + been being + V3 (rất hiếm)", "Thường diễn đạt lại bằng chủ động."],
      ["Tương lai đơn", "will + be + V3", "The results will be announced."],
      ["Tương lai tiếp diễn", "will + be being + V3 (ít dùng)", "The road will be being repaired at 8 a.m. (nặng nề)."],
      ["Tương lai hoàn thành", "will + have been + V3", "The project will have been completed by June."],
      ["Tương lai hoàn thành tiếp diễn", "will have been being + V3 (cực hiếm)", "Nên viết lại để câu tự nhiên và dễ hiểu."]
    ] }, examples: [
      { en: "The bridge was being inspected when the storm began.", vi: "Cây cầu đang được kiểm tra thì cơn bão bắt đầu.", note: "Quá khứ tiếp diễn bị động: was being + V3." },
      { en: "By Friday, all the tickets will have been sold.", vi: "Đến thứ Sáu, toàn bộ vé sẽ được bán hết.", note: "Tương lai hoàn thành bị động: will have been + V3." }
    ] },
    { title: "3. Các bước chuyển câu chủ động sang bị động", paragraphs: [
      "Bước 1: xác định chủ ngữ (người làm), động từ chính và tân ngữ (đối tượng nhận hành động). Bước 2: đưa tân ngữ phù hợp lên đầu câu làm chủ ngữ mới. Bước 3: xác định thì và thể của động từ trong câu gốc để chọn be. Bước 4: đổi động từ chính sang V3. Bước 5: đổi đại từ ở vị trí cần thiết, thêm by + tác nhân nếu cần, rồi kiểm tra lại trạng từ và nghĩa.",
      "Ví dụ: ‘The editor has corrected the errors.’ The errors là tân ngữ số nhiều nên đưa lên đầu; thì hiện tại hoàn thành được giữ lại; has đổi thành have theo chủ ngữ mới; động từ correct chuyển thành corrected. Kết quả: ‘The errors have been corrected by the editor.’",
      "Không phải cụm đứng sau động từ nào cũng là tân ngữ. Trong ‘They arrived at noon’, at noon là trạng ngữ thời gian, không thể đưa lên làm chủ ngữ bị động. Hãy xác định chức năng ngữ pháp, không chỉ dựa vào vị trí sau động từ."
    ], table: { head: ["Dạng câu", "Chủ động", "Bị động"], rows: [
      ["Khẳng định", "They approved the plan.", "The plan was approved."],
      ["Phủ định", "They did not approve the plan.", "The plan was not approved."],
      ["Câu hỏi Yes/No", "Did they deliver the parcel?", "Was the parcel delivered?"],
      ["Câu hỏi Wh-", "When will they publish the list?", "When will the list be published?"]
    ] }, bullets: ["Do/does/did không được giữ lại khi be đã đảm nhiệm vai trò trợ động từ trong câu bị động.", "Not đứng sau trợ động từ đầu tiên: has not been sent; will not be completed.", "By + đại từ phải dùng dạng tân ngữ: by me, by her, by them.", "Trạng từ tần suất thường đứng sau be đầu tiên: is usually checked; has already been sent."] },
    { title: "4. Bị động với hai tân ngữ và động từ có giới từ", paragraphs: [
      "Một số động từ như give, send, offer, tell, teach có thể có hai tân ngữ: người nhận và vật/thông tin được trao. Có thể chọn một trong hai tân ngữ làm chủ ngữ bị động, tùy điều muốn nhấn mạnh. Khi đưa vật lên đầu, thường cần giữ giới từ to hoặc for trước người nhận.",
      "Không phải động từ nào có nghĩa ‘nói/giải thích cho ai’ cũng dùng được cả hai cách. Explain thường theo mẫu explain something to someone; vì vậy không viết ‘I was explained the rule’. Cách đúng là ‘The rule was explained to me’.",
      "Với cụm động từ có giới từ/tiểu từ như look after, laugh at, refer to, deal with, look into, phần giới từ phải được giữ lại sau V3."
    ], table: { head: ["Động từ", "Nhấn người nhận", "Nhấn vật/thông tin"], rows: [
      ["give", "I was given a new laptop.", "A new laptop was given to me."],
      ["send", "The applicants were sent an email.", "An email was sent to the applicants."],
      ["offer", "Mai was offered a position.", "A position was offered to Mai."],
      ["explain", "Không dùng: I was explained the rule.", "The rule was explained to me."],
      ["buy", "I was bought a coffee. (ngữ cảnh phù hợp)", "A coffee was bought for me."]
    ] }, examples: [
      { en: "The injured cyclist was looked after by a nurse.", vi: "Người đi xe đạp bị thương được một điều dưỡng chăm sóc.", note: "Giữ after trong cụm look after." },
      { en: "Every complaint will be dealt with within five working days.", vi: "Mọi khiếu nại sẽ được xử lý trong vòng năm ngày làm việc.", note: "Deal with → be dealt with." },
      { en: "This discrepancy must be looked into immediately.", vi: "Sai lệch này phải được xem xét ngay lập tức.", note: "Look into → be looked into." }
    ], bullets: ["By thường chỉ người/vật thực hiện; with thường chỉ công cụ: The seal was cut with a knife.", "Không bỏ giới từ trong phrasal/prepositional verbs khi chuyển sang bị động."] },
    { title: "5. Bị động tường thuật: It is said that / S is said to", paragraphs: [
      "Dùng với các động từ tường thuật/nhận định như say, believe, think, report, know, expect, consider. Có hai cách phổ biến: It + be + V3 + that-clause; hoặc chủ ngữ của mệnh đề that + be + V3 + to-infinitive.",
      "Cần phân biệt thời điểm người ta đưa ra nhận định với thời điểm sự việc xảy ra. To do diễn tả trạng thái/hành động cùng thời điểm hoặc sau thời điểm nhận định; to be doing nhấn hành động đang diễn ra; to have done diễn tả việc xảy ra trước; to have been done diễn tả việc đã xảy ra trước và chủ ngữ chịu tác động."
    ], table: { head: ["Quan hệ thời gian", "Cấu trúc", "Ví dụ"], rows: [
      ["Cùng thời điểm/trạng thái", "S + be said + to + V", "He is said to own three shops."],
      ["Đang diễn ra", "S + be said + to be + V-ing", "She is reported to be working abroad."],
      ["Xảy ra trước đó", "S + be said + to have + V3", "They are said to have left early."],
      ["Bị tác động trước đó", "S + be said + to have been + V3", "The files are believed to have been deleted."]
    ] }, examples: [
      { en: "It is believed that the painting is valuable.", vi: "Người ta tin rằng bức tranh có giá trị.", note: "Dạng It + be + V3 + that." },
      { en: "The explorer is believed to have discovered the cave in 1982.", vi: "Nhà thám hiểm được cho là đã phát hiện hang động vào năm 1982.", note: "Sự việc xảy ra trước nhận định hiện tại nên dùng to have + V3." }
    ] },
    { title: "6. Modal verbs, get + V3 và các cấu trúc đặc biệt", paragraphs: [
      "Sau động từ khuyết thiếu, bị động có dạng modal + be + V3. Nếu nói về việc đáng lẽ đã được làm trong quá khứ, dùng modal + have been + V3. Các cấu trúc không chia thì cũng thường gặp: to be + V3 và being + V3.",
      "Get + V3 là dạng bị động thường gặp trong giao tiếp, nhấn vào sự việc xảy đến với chủ ngữ; sắc thái có thể tích cực hoặc tiêu cực. Phân biệt get + V3 với get + object + V3, nghĩa là thu xếp để việc gì được thực hiện. Have + object + V3 cũng thường diễn tả việc thuê/nhờ người khác làm, nhưng tùy ngữ cảnh có thể nói về sự cố bất lợi mà chủ ngữ gặp phải.",
      "Một số động từ đổi cấu trúc khi chuyển bị động: make + O + V chuyển thành be made + to-V; see/hear + O + V có thể chuyển thành be seen/heard + to-V. Với let mang nghĩa cho phép, thường dùng be allowed to thay vì be let to."
    ], table: { head: ["Cấu trúc", "Ví dụ", "Ghi nhớ"], rows: [
      ["Modal + be + V3", "The form must be signed.", "Biểu mẫu phải được ký."],
      ["Modal + have been + V3", "The backup should have been created.", "Đáng lẽ bản sao lưu phải được tạo."],
      ["to be + V3", "The documents need to be translated.", "Tài liệu cần được dịch."],
      ["being + V3", "She dislikes being interrupted.", "Cô ấy không thích bị ngắt lời."],
      ["get + V3", "Lan got promoted.", "Lan được thăng chức."],
      ["have + O + V3", "I had my glasses repaired.", "Tôi mang kính đi sửa."],
      ["be made + to-V", "We were made to wait.", "Chúng tôi bị buộc phải chờ."],
      ["be allowed to-V", "Visitors were allowed to take photos.", "Khách được phép chụp ảnh."],
      ["be seen/heard + to-V", "He was seen to enter the office.", "Người ta thấy anh ấy bước vào văn phòng."]
    ] }, bullets: ["Make someone do → someone is/was made to do: khi sang bị động phải thêm to.", "Let someone do → someone is/was allowed to do.", "Nếu see/hear + O + V-ing, dạng V-ing thường được giữ lại: She was heard singing.", "Have/get + object + V3 không giống hoàn toàn bị động thông thường; chủ ngữ thường là người thu xếp hoặc trải nghiệm sự việc."] },
    { title: "7. Khi nào không dùng bị động?", paragraphs: [
      "Thông thường, chỉ động từ có tân ngữ trực tiếp phù hợp mới chuyển được sang bị động. Nội động từ không có tân ngữ để đưa lên làm chủ ngữ. Một số động từ chỉ sở hữu, quan hệ hoặc trạng thái cũng không dùng bị động trong nghĩa thông thường.",
      "Cần xét đúng nghĩa của động từ trong câu. Have nghĩa sở hữu trong ‘She has a car’ không chuyển thành ‘A car is had by her’. Nhưng have trong ‘She had her car repaired’ thuộc cấu trúc nhờ/thuê người sửa xe và hoàn toàn đúng. Linking verbs như become, seem, look khi nối chủ ngữ với tính từ/bổ ngữ cũng không tạo bị động theo cách thông thường."
    ], table: { head: ["Động từ/nhóm", "Cách dùng đúng", "Không viết"], rows: [
      ["happen / occur", "The accident happened yesterday.", "The accident was happened."],
      ["arrive", "The train arrived late.", "The train was arrived late."],
      ["die", "The plant died.", "The plant was died."],
      ["have (sở hữu)", "This flat has two balconies.", "Two balconies are had."],
      ["belong to", "The land belongs to the university.", "The land is belonged to…"],
      ["linking verb", "The room became quiet.", "The room was become quiet."]
    ] }, bullets: ["Không nhầm trạng ngữ sau động từ với tân ngữ.", "Không chuyển bị động máy móc chỉ vì câu tiếng Việt có từ ‘bị/được’. ", "Một động từ có thể dùng được ở bị động trong nghĩa này nhưng không dùng ở nghĩa khác."] },
    { title: "8. Bị động trong IELTS Writing Task 1 và quy trình", paragraphs: [
      "Trong bài mô tả quy trình, bị động hữu ích khi sản phẩm/vật liệu là trọng tâm và người thực hiện không quan trọng. Với quy trình chung, hiện tại đơn bị động thường được dùng để mô tả từng công đoạn. Nếu sơ đồ có mốc quá khứ hoặc kế hoạch tương lai, phải chọn thì theo mốc đó thay vì mặc định hiện tại đơn.",
      "Có thể nối các bước bằng first, next, after that, subsequently và finally. Chỉ mô tả những gì sơ đồ thể hiện; không tự thêm máy móc, nhiệt độ, người vận hành hoặc công đoạn không có trong hình. Những thay đổi tự nhiên như water evaporates thường dùng chủ động vì nước tự bay hơi, không phải chịu tác động từ một tác nhân bên ngoài."
    ], examples: [
      { en: "First, the used bottles are sorted by colour.", vi: "Đầu tiên, các chai đã qua sử dụng được phân loại theo màu.", note: "Hiện tại đơn bị động cho công đoạn trong quy trình." },
      { en: "Next, they are washed and crushed into small pieces.", vi: "Tiếp theo, chúng được rửa sạch và nghiền thành những mảnh nhỏ.", note: "Hai hành động cùng tác động lên bottles." },
      { en: "Finally, the glass is melted and shaped into new bottles.", vi: "Cuối cùng, thủy tinh được nấu chảy và tạo hình thành chai mới.", note: "Dùng bị động vì vật liệu là trọng tâm." }
    ], bullets: ["Dùng After being + V3 khi rút gọn mệnh đề bị động: After being washed, the containers are dried.", "Không viết After washed…; có thể viết After they are washed… nếu muốn giữ mệnh đề đầy đủ.", "Không ép các quá trình tự nhiên thành bị động nếu chủ thể tự thực hiện thay đổi."] },
    { title: "9. Lỗi thường gặp và cách tự kiểm tra", paragraphs: [
      "Khi rà soát câu bị động, kiểm tra lần lượt: có be chưa; be đã chia đúng thì và số ít/số nhiều chưa; động từ chính đã ở V3 chưa; giới từ của cụm động từ có được giữ lại không; đại từ sau by đã ở dạng tân ngữ chưa; câu mới có giữ đúng ý nghĩa và mốc thời gian không."
    ], table: { head: ["Sai", "Đúng", "Lý do"], rows: [
      ["The room cleaned every day.", "The room is cleaned every day.", "Thiếu be."],
      ["The house was build in 1990.", "The house was built in 1990.", "Bị động dùng V3, không dùng V2/nguyên mẫu."],
      ["The report has finished by him.", "The report has been finished by him.", "Hiện tại hoàn thành bị động cần has been + V3."],
      ["I was chosen by she.", "I was chosen by her.", "Sau by dùng đại từ tân ngữ."],
      ["The parcel was opened by scissors.", "The parcel was opened with scissors.", "With thường chỉ dụng cụ."],
      ["We were explained the rule.", "The rule was explained to us.", "Explain something to someone."],
      ["The driver was made pay.", "The driver was made to pay.", "Be made + to-V."],
      ["The speaker was laughed by them.", "The speaker was laughed at by them.", "Giữ giới từ at trong laugh at."]
    ] }, bullets: ["Không thêm by + người thực hiện nếu không cần thiết.", "Không đổi has thành have hoặc ngược lại một cách máy móc; phải chia theo chủ ngữ mới.", "Không tự bỏ being trong thì tiếp diễn bị động.", "Không dùng bị động với happen, arrive, die trong nghĩa thông thường."] }
  ];
}

function getDeepDive(topic: Topic): LessonSection {
  const t = topic.title.toLowerCase();
  if (t.includes("bị động")) return { title: "7. Phân tích chuyên sâu: cách chuyển và các trường hợp đặc biệt", paragraphs: [
    "Bước 1: xác định tân ngữ của câu chủ động. Chỉ tân ngữ phù hợp mới có thể trở thành chủ ngữ của câu bị động. Bước 2: xác định thì của động từ ở câu gốc. Bước 3: chọn đúng dạng be theo thì và theo chủ ngữ mới. Bước 4: chuyển động từ chính sang V3. Bước 5: thêm by + tác nhân nếu người thực hiện có ý nghĩa thông tin.",
    "Nếu câu có hai tân ngữ, thường có thể chọn tân ngữ chỉ người hoặc vật làm chủ ngữ bị động: They gave me a present → I was given a present / A present was given to me. Cần giữ đúng giới từ đi kèm động từ khi cấu trúc yêu cầu.",
    "Với động từ khuyết thiếu, giữ modal verb và thêm be + V3: The form must be signed. Với hiện tại hoàn thành, dùng have/has been + V3; với quá khứ hoàn thành, dùng had been + V3. Không được bỏ been trong các thì hoàn thành.",
    "Một số động từ có giới từ vẫn giữ giới từ ở cuối cụm: The issue was dealt with. Khi chuyển câu hỏi, đảo trợ động từ phù hợp: Was the room cleaned? Khi chuyển mệnh lệnh, có thể dùng Let + object + be + V3 trong văn phong trang trọng."
  ], bullets: ["Không chuyển các nội động từ không có tân ngữ như happen, arrive, sleep thành bị động theo cách thông thường.", "Không dùng by nếu tác nhân không quan trọng hoặc đã rõ; dùng with để nêu công cụ/chất liệu khi phù hợp.", "Phân biệt be + V3 (bị động) với be + adjective (trạng thái): The door was closed có thể cần ngữ cảnh để xác định nghĩa."] };
  if (t.includes("điều kiện")) return { title: "7. Phân biệt các loại và cách chọn đúng", paragraphs: [
    "Hãy xác định điều kiện có thật hay giả định, sau đó xác định mốc thời gian. Loại 0 nói về quy luật hoặc kết quả luôn đúng; loại 1 nói về khả năng có thể xảy ra; loại 2 giả định trái hoặc khó xảy ra ở hiện tại/tương lai; loại 3 nhìn lại một điều đã không xảy ra trong quá khứ.",
    "Câu điều kiện hỗn hợp kết hợp hai mốc thời gian: điều kiện quá khứ tạo ra kết quả hiện tại (If + had + V3, would + V) hoặc điều kiện hiện tại giải thích kết quả quá khứ (If + quá khứ đơn, would have + V3). Chọn dạng theo ý nghĩa, không học thuộc máy móc một công thức.",
    "Unless thường mang nghĩa if…not. Provided/providing that và as long as nhấn mạnh điều kiện cần đáp ứng. Even if diễn tả kết quả vẫn giữ nguyên dù điều kiện xảy ra."
  ], bullets: ["Không đặt will trong mệnh đề if thông thường khi nói về tương lai.", "Were thường được dùng trong If I were you và các giả định trang trọng.", "Đảo ngữ có thể thay if: Had I known…, Were I you…, Should you need…"] };
  if (t.includes("hiện tại") || t.includes("quá khứ") || t.includes("tương lai")) return { title: "7. Cách chọn thì trong ngữ cảnh thực tế", paragraphs: [
    "Trước khi chia động từ, hãy xác định thời điểm nói và mốc mà câu đang đề cập. Sau đó tự hỏi hành động là thói quen/sự thật, đang diễn ra, đã hoàn tất, hay nhấn mạnh quá trình. Ý nghĩa này quyết định lựa chọn thì tốt hơn việc chỉ nhìn một trạng từ đơn lẻ.",
    "Phân biệt simple và continuous: simple thường trình bày sự việc như một sự kiện, thói quen hoặc trạng thái; continuous đặt người nghe vào giữa quá trình đang diễn ra. Phân biệt perfect và simple: perfect nhấn mối liên hệ với một mốc tham chiếu, còn simple thường kể sự việc trong khoảng thời gian đã xác định.",
    "Khi có hai hành động, hãy xác định hành động nào xảy ra trước, hành động nào đang diễn ra làm nền và hành động nào xen vào. Với mệnh đề thời gian tương lai bắt đầu bằng when, after, before, until, as soon as, tiếng Anh thường dùng hiện tại đơn thay cho will trong chính mệnh đề thời gian."
  ], bullets: ["Kiểm tra động từ bất quy tắc ở V2 và V3.", "Không dùng thì hoàn thành với mốc quá khứ đã kết thúc nếu cấu trúc không cho phép.", "Động từ chỉ trạng thái thường không dùng ở tiếp diễn trong nghĩa thông thường."] };
  if (t.includes("so sánh")) return { title: "7. Quy tắc biến đổi và lỗi dễ nhầm", paragraphs: [
    "Khi chọn dạng so sánh, xác định số đối tượng được so sánh và độ dài/cấu tạo của tính từ hoặc trạng từ. So sánh hơn thường đặt than sau thành phần so sánh; so sánh nhất cần xác định phạm vi nhóm; so sánh bằng giữ tính từ/trạng từ ở dạng nguyên cấp.",
    "Với tính từ ngắn, chú ý quy tắc chính tả: tận cùng -e thêm -r/-st; phụ âm + y đổi y thành i; một số từ dạng phụ âm-nguyên âm-phụ âm gấp đôi phụ âm cuối. Tính từ dài thường dùng more/most. Một số dạng bất quy tắc phải ghi nhớ riêng như good–better–best và bad–worse–worst."
  ], bullets: ["Không dùng more cùng lúc với đuôi -er.", "Không bỏ the trong cấu trúc so sánh nhất thông thường.", "Trong as…as, không dùng dạng so sánh hơn hoặc nhất."] };
  if (t.includes("mạo từ")) return { title: "7. Cách quyết định a, an, the hoặc không dùng mạo từ", paragraphs: [
    "Bắt đầu bằng việc xác định danh từ đếm được số ít, danh từ số nhiều hay danh từ không đếm được. Danh từ đếm được số ít thường cần từ hạn định; a/an giới thiệu một đối tượng chưa xác định, còn the dùng khi đối tượng đã xác định hoặc có thể nhận diện từ ngữ cảnh.",
    "A hay an được quyết định bởi âm đầu khi phát âm, không phải chữ cái đầu. Dùng an hour vì h không phát âm; dùng a university vì âm đầu là /j/. Khi nói về một loại sự vật nói chung bằng danh từ số nhiều hoặc không đếm được, thường không dùng mạo từ."
  ], bullets: ["Dùng the khi nhắc lại đối tượng đã được giới thiệu.", "Không dùng a/an trước danh từ số nhiều hoặc không đếm được.", "Tên riêng, bữa ăn, môn học và ngôn ngữ thường không có mạo từ, nhưng có ngoại lệ theo cụm cố định."] };
  return { title: "7. Mở rộng kiến thức và cách vận dụng", paragraphs: [
    `Khi áp dụng chủ điểm “${topic.title}”, cần phân tích chức năng của cụm từ trong câu thay vì chỉ nhận diện hình thức bề mặt. Một cấu trúc có thể thay đổi theo chủ ngữ, thì, loại mệnh đề hoặc thành phần đứng sau nó. Vì vậy, hãy đọc đủ cả cụm trước và sau chỗ trống.`,
    `Đối chiếu các công thức ở phần 2 với từng ví dụ ở phần 4. Với mỗi ví dụ, hãy thử thay chủ ngữ, đổi câu sang phủ định hoặc nghi vấn, và thay đổi mốc thời gian nếu cấu trúc cho phép. Việc biến đổi có kiểm soát giúp hiểu bản chất quy tắc và tránh học thuộc một câu mẫu duy nhất.`,
    "Khi viết câu của riêng mình, ưu tiên câu ngắn, rõ chủ ngữ và động từ. Sau đó mới mở rộng bằng trạng từ, cụm giới từ, mệnh đề phụ hoặc liên từ. Cuối cùng kiểm tra sự hoà hợp, dạng động từ, trật tự từ và nghĩa tiếng Việt."
  ], bullets: ["Xác định vai trò ngữ pháp của từ/cụm từ cần dùng.", "Đọc cả câu để xác định quan hệ nghĩa và mốc thời gian.", "Đối chiếu công thức, sau đó kiểm tra ngoại lệ và cách kết hợp từ.", "Tự tạo ít nhất ba câu mới để kiểm tra khả năng vận dụng."] };
}

function getQuiz(topic: Topic): Quiz {
  const t = topic.title.toLowerCase();
  if (t.includes("bị động")) return { question: "Chọn câu bị động đúng của: “The manager has sent the documents.”", options: ["The documents have been sent by the manager.", "The documents has been sent by the manager.", "The documents were sent by the manager.", "The documents have sent by the manager."], answer: 0, explanation: "Câu gốc ở hiện tại hoàn thành nên dùng have/has been + V3. Chủ ngữ mới The documents là số nhiều nên chọn have been sent. Không đổi thì sang quá khứ đơn." };
  if (t.includes("điều kiện loại 1")) return { question: "If it ___ tomorrow, we will stay at home.", options: ["will rain", "rains", "rained", "would rain"], answer: 1, explanation: "Điều kiện loại 1 dùng hiện tại đơn trong mệnh đề if: If + S + V(s/es), S + will + V." };
  if (t.includes("điều kiện loại 2")) return { question: "If I ___ you, I would accept the offer.", options: ["am", "was being", "were", "will be"], answer: 2, explanation: "Câu điều kiện loại 2 giả định trái hiện tại. Mẫu trang trọng thường dùng were cho mọi chủ ngữ: If I were you." };
  if (t.includes("điều kiện loại 3")) return { question: "If she had studied harder, she ___ the exam.", options: ["will pass", "would pass", "would have passed", "passed"], answer: 2, explanation: "Loại 3: If + had + V3, would have + V3; diễn tả điều trái với quá khứ." };
  if (t.includes("hiện tại đơn")) return { question: "My brother ___ to work by bus every day.", options: ["go", "goes", "is go", "going"], answer: 1, explanation: "My brother là chủ ngữ ngôi thứ ba số ít; hiện tại đơn thêm -es vào go → goes." };
  if (t.includes("so sánh hơn")) return { question: "This task is ___ than the previous one.", options: ["more easy", "easier", "the easiest", "easy"], answer: 1, explanation: "Easy là tính từ hai âm tiết tận cùng phụ âm + y; đổi y thành i rồi thêm -er: easier." };
  if (t.includes("so sánh nhất")) return { question: "This is ___ building in the city.", options: ["taller", "the tallest", "more tall", "the most tall"], answer: 1, explanation: "Tall là tính từ một âm tiết; so sánh nhất dùng the + tallest." };
  if (t.includes("so sánh bằng")) return { question: "This bag is as ___ as that one.", options: ["heavier", "heavy", "heaviest", "more heavy"], answer: 1, explanation: "Trong as…as, tính từ/trạng từ dùng dạng nguyên cấp: as + adjective + as." };
  if (t.includes("hoà hợp") || t.includes("hòa hợp")) return { question: "Each of the students ___ a textbook.", options: ["have", "are having", "has", "were"], answer: 2, explanation: "Each of + danh từ số nhiều thường đi với động từ số ít; đáp án là has." };
  if (t.includes("mạo từ")) return { question: "She is ___ honest person.", options: ["a", "an", "the", "no article"], answer: 1, explanation: "Honest có âm đầu là nguyên âm vì h câm, nên dùng an." };
  if (t.includes("used to")) return { question: "I ___ play football when I was a child.", options: ["am used to", "used to", "use to", "get used to"], answer: 1, explanation: "Used to + V diễn tả thói quen trong quá khứ nay không còn." };
  if (t.includes("because")) return { question: "The flight was delayed ___ the heavy fog.", options: ["because", "because of", "although", "despite of"], answer: 1, explanation: "Sau because of dùng danh từ/cụm danh từ; the heavy fog là cụm danh từ." };
  const keyRule = getFormula(topic).formula[0];
  return { question: `Quy tắc nào sau đây là trọng tâm của chủ điểm “${topic.title}”?`, options: [keyRule, "Luôn thêm -s vào mọi động từ trong câu.", "Mọi mệnh đề đều phải dùng will để nói về tương lai.", "Có thể bỏ qua chủ ngữ và trật tự từ khi viết câu."], answer: 0, explanation: `Đáp án A tóm tắt quy tắc cốt lõi của bài. ${topic.detail} Hãy đọc lại phần công thức và ví dụ để hiểu cách áp dụng.` };
}

export default function GrammarLibrary({ initialGroup }: { initialGroup?: string } = {}) {
  const [selectedGroup, setSelectedGroup] = useState<string | null>(initialGroup ?? null);
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  const [query, setQuery] = useState("");
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [completed, setCompleted] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem("ati-grammar-completed") || "[]") as string[]; } catch { return []; }
  });
  const total = groups.reduce((sum, group) => sum + group.topics.length, 0);
  const activeGroup = groups.find((group) => group.id === selectedGroup);
  const lessonSections = selectedTopic ? (selectedTopic.title.toLowerCase().includes("bị động") ? getPassiveSections() : [...getLessonSections(selectedTopic), getDeepDive(selectedTopic)]) : [];
  const quiz = selectedTopic ? getQuiz(selectedTopic) : null;
  const filteredGroups = useMemo(() => groups.map((group) => ({
    ...group,
    topics: group.topics.filter((topic) => `${topic.title} ${topic.summary}`.toLocaleLowerCase("vi").includes(query.trim().toLocaleLowerCase("vi")))
  })).filter((group) => group.topics.length > 0), [query]);
  const toggleComplete = (title: string) => {
    setCompleted((current) => {
      const next = current.includes(title) ? current.filter((item) => item !== title) : [...current, title];
      localStorage.setItem("ati-grammar-completed", JSON.stringify(next));
      return next;
    });
  };

  if (selectedTopic) {
    const isDone = completed.includes(selectedTopic.title);
    return <div className="grammar-library">
      <button className="grammar-back" onClick={() => { setSelectedTopic(null); setQuizChoice(null); }}><ArrowLeft size={17} /> Quay lại danh sách chủ điểm</button>
      <article className="grammar-lesson">
        <div className="grammar-kicker">ATI LEARN ENGLISH · LÝ THUYẾT · BÀI HỌC</div>
        <h1>{selectedTopic.title}</h1>
        <p className="grammar-lead">{selectedTopic.summary}</p>
        <div className="grammar-lesson-meta"><span><BookOpen size={15}/> Bài học chi tiết</span><span><Clock3 size={15}/> Tự học theo tốc độ của bạn</span></div>
        {lessonSections.map((section) => <section className="grammar-lesson-section" key={section.title}>
          <h2>{section.title}</h2>
          {section.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          {section.table && <div className="grammar-table-wrap"><table className="grammar-table"><thead><tr>{section.table.head.map((head) => <th key={head}>{head}</th>)}</tr></thead><tbody>{section.table.rows.map((row, index) => <tr key={index}>{row.map((cell, i) => <td key={i}>{cell}</td>)}</tr>)}</tbody></table></div>}
          {section.bullets && <ul>{section.bullets.map((bullet, index) => <li key={index}>{bullet}</li>)}</ul>}
          {section.examples && <div className="grammar-examples">{section.examples.map((example, index) => <div className="grammar-example" key={index}><div className="grammar-example-label">VÍ DỤ {index + 1}</div><strong>{example.en}</strong><span>{example.vi}</span>{example.note && <small>{example.note}</small>}</div>)}</div>}
        </section>)}
        {quiz && <section className="grammar-quiz">
          <div className="grammar-quiz-heading"><CircleHelp size={20}/><div><h2>Tự kiểm tra kiến thức</h2><p>Chọn một đáp án để xem kết quả và giải thích.</p></div></div>
          <strong className="grammar-quiz-question">{quiz.question}</strong>
          <div className="grammar-quiz-options">{quiz.options.map((option, index) => <button key={index} className={`grammar-quiz-option ${quizChoice === index ? (index === quiz.answer ? "correct" : "incorrect") : ""}`} onClick={() => setQuizChoice(index)}>{String.fromCharCode(65 + index)}. {option}</button>)}</div>
          {quizChoice !== null && <div className={`grammar-quiz-feedback ${quizChoice === quiz.answer ? "correct" : "incorrect"}`}><strong>{quizChoice === quiz.answer ? "Chính xác!" : "Chưa đúng, hãy thử lại."}</strong><p>{quiz.explanation}</p></div>}
        </section>}
        <div className="grammar-lesson-actions"><button className={`grammar-complete ${isDone ? "done" : ""}`} onClick={() => toggleComplete(selectedTopic.title)}>{isDone ? <CheckCircle2 size={18} /> : <BookOpen size={18} />}{isDone ? "Đã hoàn thành" : "Đánh dấu đã học"}</button></div>
      </article>
    </div>;
  }

  if (activeGroup) return <div className="grammar-library">
    <button className="grammar-back" onClick={() => setSelectedGroup(null)}><ArrowLeft size={17} /> Tất cả nhóm ngữ pháp</button>
    <div className="grammar-page-heading"><div className="grammar-kicker">LÝ THUYẾT · CHỦ ĐIỂM</div><h1>{activeGroup.title}</h1><p>{activeGroup.topics.length} chủ điểm · Chọn một bài để mở toàn bộ nội dung học</p></div>
    <div className="grammar-topic-list">{activeGroup.topics.map((topic, index) => <button className="grammar-topic-row" key={topic.title} onClick={() => { setSelectedTopic(topic); setQuizChoice(null); }}><span className="grammar-topic-number">{String(index + 1).padStart(2, "0")}</span><span className="grammar-topic-copy"><strong>{topic.title}</strong><small>{topic.summary}</small></span>{completed.includes(topic.title) && <CheckCircle2 className="grammar-done-icon" size={17} />}<ChevronRight size={18} /></button>)}</div>
  </div>;

  return <div className="grammar-library">
    <div className="grammar-page-heading"><div className="grammar-kicker">ATI LEARN ENGLISH · LÝ THUYẾT</div><h1>Ngữ pháp tiếng Anh</h1><p>78 chủ điểm được chia thành 6 nhóm, nội dung học được tích hợp trực tiếp trong ATI.</p></div>
    <div className="grammar-summary"><div><BookOpen size={19} /><strong>{total} chủ điểm</strong></div><div><CheckCircle2 size={19} /><strong>{completed.length}/{total} đã học</strong></div><div><Clock3 size={19} /><strong>Học theo tiến độ</strong></div></div>
    <label className="grammar-search"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm chủ điểm ngữ pháp..." />{query && <button onClick={() => setQuery("")} aria-label="Xóa tìm kiếm"><X size={16} /></button>}</label>
    <div className="grammar-groups">{filteredGroups.map((group, index) => <button className="grammar-group-card" key={group.id} onClick={() => { setSelectedGroup(group.id); setQuery(""); }}><span className="grammar-group-index">{String(index + 1).padStart(2, "0")}</span><span className="grammar-group-content"><strong>{group.title}</strong><small>{group.topics.length} chủ điểm</small></span><ChevronRight size={19} /></button>)}</div>
    {query && <div className="grammar-search-results">{filteredGroups.reduce((sum, group) => sum + group.topics.length, 0)} kết quả phù hợp. Chọn nhóm để xem bài học.</div>}
  </div>;
}
