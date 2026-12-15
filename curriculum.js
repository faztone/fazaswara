// Each module contains a title and four observable skill challenges.
const modules = {
  Piano: [
    [
      'Mengenal piano|Menemukan kelompok dua tuts hitam|Menemukan nada C|Membedakan register rendah dan tinggi|Menekan satu tuts dengan rileks',
      'Postur|Mengatur tinggi duduk|Menempatkan kaki dengan stabil|Membentuk tangan melengkung|Melepas ketegangan bahu',
      'Nomor jari|Menyebut nomor jari kanan|Menyebut nomor jari kiri|Memainkan pola lima jari kanan|Memainkan pola lima jari kiri',
      'Ketukan|Mengikuti ketukan metronom|Menghitung empat ketuk|Membedakan nada panjang dan pendek|Memainkan ritme seperempat dan setengah',
      'Notasi awal|Mengenali garis paranada|Membaca nada C tengah|Membaca nada sekitar C|Menghubungkan not dengan tuts',
      'Tangan kanan|Memainkan C sampai G|Menjaga tempo lima nada|Mengulang motif dua birama|Memainkan melodi pendek',
      'Tangan kiri|Memainkan pola lima nada kiri|Menahan nada panjang kiri|Mengikuti ketukan dengan kiri|Memainkan bass akar',
      'Dua tangan|Bermain serempak pada ketukan satu|Memainkan pola cermin|Menjaga satu tangan tetap diam|Menggabungkan melodi dan bass',
      'Akor dasar|Mengenali triad mayor|Mengenali triad minor|Memainkan C F G|Mengiringi melodi dengan akor',
      'Repertoar awal|Membaca bentuk lagu pendek|Memulai dengan hitungan|Menjaga tempo sampai akhir|Memainkan lagu utuh'
    ],
    [
      'Tangga nada|Memainkan C mayor satu oktaf|Memainkan G mayor satu oktaf|Menggunakan fingering konsisten|Menjaga nada naik turun rata',
      'Inversi|Mengenali root position|Memainkan inversi pertama|Memainkan inversi kedua|Memilih inversi terdekat',
      'Pola kiri|Memainkan bass dan akor|Memainkan bass oktaf|Memainkan pola 1-5-1|Menjaga pola kiri stabil',
      'Artikulasi|Memainkan legato|Memainkan staccato|Membedakan panjang sentuhan|Menggabungkan artikulasi',
      'Pedal|Menggunakan sustain dasar|Mengganti pedal saat akor berubah|Menghindari bunyi bertumpuk|Mengiringi frase dengan pedal',
      'Ritme|Membaca not seperdelapan|Menghitung tanda istirahat|Memainkan pola bertitik|Mengikuti metronom',
      'Progresi|Memainkan I-IV-V|Memainkan I-V-vi-IV|Mentransposisi C ke G|Menghubungkan inversi',
      'Koordinasi|Menggabungkan bass dan melodi|Menahan melodi saat bass bergerak|Mengiringi dengan pola berulang|Menjaga ketukan dua tangan',
      'Dinamika|Memainkan piano dan forte|Membuat crescendo|Menonjolkan melodi|Membentuk akhir frase',
      'Repertoar|Membaca lagu baru sederhana|Menentukan progresi akor|Melatih bagian sulit|Memainkan dua bagian lagu'
    ],
    [
      'Tonalitas|Memainkan F mayor|Memainkan D mayor|Memainkan B mol mayor|Menggunakan fingering lintas oktaf',
      'Akor warna|Memainkan sus2|Memainkan sus4 dan resolusi|Memainkan add9|Memilih warna akor sesuai lagu',
      'Slash chord|Membaca nada bass slash|Memainkan inversi dengan bass tepat|Memainkan slash non-inversi|Menghubungkan dua slash chord',
      'Pola bass|Memainkan pola ballad|Memainkan pola walking sederhana|Memainkan pola waltz|Memilih pola sesuai birama',
      'Ritme lanjut|Membaca sinkopasi|Memainkan tie melintasi ketukan|Menjaga pulse saat sinkopasi|Mengiringi birama tiga',
      'Arpeggio|Memainkan triad pecah|Memainkan arpeggio dua tangan|Menjaga legato arpeggio|Mengubah pola arpeggio',
      'Fill|Memainkan fill dua nada|Memainkan fill pada akhir frase|Menyisipkan fill tanpa kehilangan tempo|Memilih nada fill sesuai akor',
      'Voice leading|Mempertahankan nada atas|Menggerakkan suara terdekat|Menghindari lompatan akor berlebih|Mendengar perpindahan suara',
      'Aransemen|Membuat intro pendek|Membuat outro pendek|Membedakan verse dan chorus|Mengatur dinamika antarbagian',
      'Repertoar|Membaca chart akor|Mengiringi lagu utuh|Mentransposisi progresi|Menampilkan aransemen mandiri'
    ],
    [
      'Skala|Memainkan skala mayor dua oktaf|Memainkan minor natural|Memainkan minor harmonik|Menjaga artikulasi skala',
      'Triad|Memainkan triad semua inversi|Mengenali fungsi tonika|Mengenali fungsi dominan|Menggunakan akor predominan',
      'Tujuh|Memainkan maj7|Memainkan dom7|Memainkan minor7|Menghubungkan akor tujuh',
      'Ritme|Memainkan pola shuffle|Memainkan comping sinkopasi|Menjaga pulse independen|Mengubah aksen ritmis',
      'Suara dalam|Menahan top note|Menggerakkan inner voice|Memisahkan tiga suara|Menyeimbangkan register',
      'Harmoni|Memainkan ii-V-I|Memainkan passing diminished|Memainkan secondary dominant|Mendengar resolusi dominan',
      'Modulasi|Mengenali tonalitas tujuan|Memainkan pivot chord|Menggunakan dominan tujuan|Mentransisi dua tonalitas',
      'Pendengaran|Menirukan motif pendek|Mengenali mayor dan minor|Mengenali gerak bass|Menuliskan ritme sederhana',
      'Improvisasi|Memainkan pentatonik|Membentuk motif improvisasi|Mengembangkan motif|Menutup frase pada chord tone',
      'Ensemble|Mengikuti aba-aba masuk|Mengisi ruang antarvokal|Mengurangi register bass saat ada bassis|Mengiringi tanpa menutupi melodi'
    ],
    [
      'Voicing|Memainkan shell voicing|Memainkan rootless voicing|Memilih guide tone|Mengatur jarak antar suara',
      'Harmoni lanjut|Memainkan altered dominant|Menggunakan tritone substitution|Memainkan rangkaian ii-V|Menganalisis resolusi akor',
      'Teknik|Memainkan skala kromatik|Mengendalikan kecepatan dengan rileks|Memainkan oktaf bergantian|Mengatur keseimbangan tangan',
      'Poliritme|Memainkan tiga lawan dua|Menjaga pulse saat poliritme|Memainkan displacement aksen|Mengiringi groove kompleks',
      'Melodic comping|Menonjolkan melodi atas|Menambah inner voice|Mengharmonisasi melodi|Mengatur register comping',
      'Transkripsi|Menemukan tonalitas dari audio|Menyalin motif dengan telinga|Mengidentifikasi fungsi akor|Memainkan hasil transkripsi',
      'Aransemen|Membuat reharmonisasi pendek|Menyusun intro tematik|Mengembangkan interlude|Membuat ending dengan cue',
      'Music direction|Memberi cue masuk|Memberi cue perubahan bagian|Mengatur dinamika ensemble|Menyiapkan chart latihan',
      'Kolaborasi|Menyisakan register bass|Menyesuaikan ruang untuk gitar|Mengiringi vokal padat|Mengubah pola saat ensemble berubah',
      'Repertoar|Menganalisis bentuk lagu kompleks|Memainkan dua gaya iringan|Memperbaiki rekaman latihan|Menampilkan aransemen lengkap'
    ],
    [
      'Persiapan panggung|Menyusun set list|Menentukan tonalitas tiap lagu|Merencanakan transisi|Menyiapkan chart pertunjukan',
      'Interpretasi|Membentuk frase panjang|Mengatur rubato|Mengendalikan warna sentuhan|Menjelaskan pilihan interpretasi',
      'Iringan vokal|Mengikuti napas vokalis|Menyesuaikan kepadatan akor|Mendukung klimaks lagu|Menjaga tempo bersama vokal',
      'Ensemble|Mendengar peran tiap instrumen|Menyesuaikan groove band|Mengikuti cue spontan|Menjaga ruang aransemen',
      'Translasi pola|Mengidentifikasi ritme serangan gitar|Menentukan register piano|Memilih chord tone penting|Menjelaskan adaptasi pola gitar',
      'Improvisasi|Mengembangkan solo tematik|Mengikuti perubahan harmoni|Mengatur tensi dan resolusi|Mengakhiri solo dengan cue',
      'Transposisi|Mentransposisi chart spontan|Mengubah tonalitas sesuai vokal|Mempertahankan voicing efektif|Menjaga kelancaran transisi',
      'Rekaman|Menyiapkan suara instrumen|Merekam take utuh|Mengevaluasi timing rekaman|Memperbaiki bagian bermasalah',
      'Simulasi|Melakukan soundcheck|Menjalankan set tanpa berhenti|Menangani perubahan mendadak|Mengevaluasi penampilan',
      'Proyek akhir|Menyiapkan aransemen sendiri|Mendokumentasikan chart|Menampilkan set repertoar|Merefleksikan hasil pertunjukan'
    ]
  ],
  Gitar: [
    [
      'Mengenal gitar|Mengenali bagian gitar|Memegang gitar dengan stabil|Mengenali enam senar|Membedakan bunyi senar',
      'Tuning|Mengenali nada senar terbuka|Menggunakan tuner|Menyetel tiap senar|Memeriksa tuning ulang',
      'Tangan kiri|Mengenali nomor jari|Menekan fret dekat kawat|Menghasilkan nada bersih|Melepas ketegangan tangan',
      'Tangan kanan|Memegang pick dengan rileks|Memetik senar terbuka|Memainkan petikan bergantian|Menjaga gerak pergelangan',
      'Ketukan|Mengikuti metronom|Menghitung empat ketuk|Memainkan not panjang dan pendek|Mengikuti tanda istirahat',
      'Akor awal|Memainkan Em|Memainkan Am|Memainkan E mayor|Menghubungkan dua akor',
      'Akor tambahan|Memainkan C mayor|Memainkan G mayor|Memainkan D mayor|Menghubungkan C G D',
      'Strumming|Memainkan downstroke|Memainkan upstroke|Menggabungkan atas bawah|Menjaga pola empat ketuk',
      'Tablatur|Mengenali garis senar tab|Membaca nomor fret|Memainkan motif tab pendek|Mengikuti urutan nada',
      'Repertoar|Membaca bentuk lagu|Mengikuti hitungan masuk|Mengiringi satu progresi|Memainkan lagu utuh'
    ],
    [
      'Akor terbuka|Memainkan Dm|Memainkan A mayor|Memainkan F sederhana|Menghubungkan akor terbuka',
      'Strumming|Memainkan pola delapan ketuk|Menggunakan aksen|Memainkan pola bertitik|Menjaga tempo saat berganti akor',
      'Petikan|Menggunakan ibu jari|Memetik telunjuk dan tengah|Memainkan pola bass atas|Mengulang pola petikan',
      'Power chord|Mengenali root power chord|Memainkan bentuk dua nada|Menggeser bentuk di fret|Mengiringi progresi power chord',
      'Pentatonik|Memainkan pola minor pentatonik|Menjaga picking bergantian|Memainkan motif pendek|Membentuk frase pentatonik',
      'Ritme|Membaca not seperdelapan|Memainkan tanda istirahat|Menjaga pulse dengan klik|Menaikkan tempo bertahap',
      'Barre|Membentuk barre sebagian|Memainkan F mayor|Memainkan B minor|Mengurangi tekanan berlebih',
      'Dinamika|Memainkan strumming lembut|Memainkan aksen kuat|Membedakan verse chorus|Mengatur volume petikan',
      'Harmoni|Mengenali progresi I IV V|Memainkan I V vi IV|Menggunakan capo|Mentransposisi bentuk dasar',
      'Repertoar|Membaca chart akor|Menggabungkan petikan dan strum|Melatih bagian sulit|Mengiringi lagu utuh'
    ],
    [
      'Barre|Memainkan barre bentuk E|Memainkan barre bentuk A|Memindahkan barre mayor|Memindahkan barre minor',
      'Triad|Mengenali root triad|Memainkan triad senar atas|Memainkan inversi triad|Menghubungkan inversi terdekat',
      'Fingerstyle|Memainkan bass bergantian|Memainkan melodi atas|Menggabungkan bass dan melodi|Menyeimbangkan volume jari',
      'Sinkopasi|Memainkan aksen offbeat|Menggunakan muted strum|Menjaga pulse sinkopasi|Menggabungkan mute dan akor',
      'Teknik melodi|Memainkan hammer-on|Memainkan pull-off|Memainkan slide|Memainkan bend terkontrol',
      'Harmoni warna|Memainkan sus2|Memainkan sus4|Memainkan add9|Menggunakan slash chord',
      'Skala|Memainkan skala mayor|Memainkan minor natural|Menghubungkan posisi pentatonik|Membentuk frase dua posisi',
      'Arpeggio|Memainkan arpeggio triad|Menggunakan alternate picking|Memainkan pola waltz|Mengubah pola sesuai birama',
      'Aransemen|Membuat intro petikan|Membuat fill pendek|Membuat outro|Membedakan bagian lagu',
      'Repertoar|Membaca chart lengkap|Mengiringi dengan dinamika|Memainkan melodi penghubung|Menampilkan aransemen mandiri'
    ],
    [
      'Teknik|Memainkan alternate picking rata|Mengendalikan muting kedua tangan|Memainkan legato tiga nada|Mengatur intonasi bend',
      'Triad|Memainkan triad senar tengah|Memainkan triad senar bawah|Menghubungkan register|Membuat comping triad',
      'Akor tujuh|Memainkan maj7|Memainkan dom7|Memainkan minor7|Menghubungkan akor tujuh',
      'Ritme|Memainkan groove shuffle|Memainkan sinkopasi enam belas|Menggunakan ghost note|Menjaga tempo groove',
      'Harmoni|Memainkan ii-V-I|Menggunakan secondary dominant|Memainkan diminished passing|Mendengar resolusi',
      'Pendengaran|Menirukan motif audio|Mengenali tonalitas|Mengidentifikasi gerak bass|Menyalin ritme',
      'Improvisasi|Membangun motif solo|Menjawab frase musikal|Mengikuti chord tone|Menyelesaikan frase',
      'Fingerstyle|Memainkan melodi dan bass independen|Menggunakan dinamika jari|Menjaga suara melodi|Mengatur sustain nada',
      'Ensemble|Mengikuti cue band|Mengurangi register bass|Mengisi ruang vokal|Menyesuaikan pola drum',
      'Repertoar|Menganalisis bentuk lagu|Mengiringi dua gaya|Merekam latihan|Menampilkan aransemen lengkap'
    ],
    [
      'Voicing|Memainkan drop 2|Memainkan shell voicing|Memilih guide tone|Menghubungkan voice leading',
      'Harmoni lanjut|Memainkan altered dominant|Menggunakan tritone substitution|Menganalisis ii-V berantai|Menggunakan substitusi akor',
      'Fretboard|Mengenali nada di seluruh fretboard|Memainkan skala di beberapa posisi|Menghubungkan posisi tanpa putus|Memilih posisi berdasarkan frase',
      'Ritme lanjut|Memainkan poliritme dasar|Menggunakan displacement|Mengatur aksen funk|Menjaga groove kompleks',
      'Chord melody|Menempatkan melodi atas|Memilih harmonisasi triad|Menambah bass terpilih|Menjaga melodi terdengar',
      'Transkripsi|Menyalin solo pendek|Mengidentifikasi artikulasi|Menganalisis harmoni solo|Memainkan transkripsi',
      'Aransemen|Membuat reharmonisasi|Menyusun intro tematik|Membuat interlude|Mengatur ending ensemble',
      'Improvisasi|Menggunakan arpeggio akor|Mengembangkan motif|Mengatur tensi solo|Mengikuti modulasi',
      'Ensemble|Menyesuaikan register dengan piano|Menyisakan ruang bass|Mengikuti cue spontan|Mengatur dinamika band',
      'Repertoar|Menganalisis bentuk kompleks|Mengiringi dua gaya|Mengevaluasi rekaman|Menampilkan aransemen lengkap'
    ],
    [
      'Persiapan panggung|Menyusun set list|Menentukan tonalitas|Merencanakan transisi|Menyiapkan chart pertunjukan',
      'Interpretasi|Membentuk frase panjang|Mengatur rubato|Mengendalikan warna petikan|Menjelaskan pilihan interpretasi',
      'Iringan vokal|Mengikuti napas vokalis|Menyesuaikan kepadatan akor|Mendukung klimaks|Menjaga tempo bersama vokal',
      'Ensemble|Mengenali peran tiap instrumen|Menyesuaikan groove band|Mengikuti cue spontan|Menjaga ruang aransemen',
      'Adaptasi pola|Mengidentifikasi ritme piano|Memilih voicing gitar|Menjaga chord tone penting|Menjelaskan adaptasi register',
      'Solo|Mengembangkan solo tematik|Mengikuti perubahan harmoni|Mengatur tensi dan resolusi|Mengakhiri solo dengan cue',
      'Transposisi|Mentransposisi chart spontan|Mengubah tonalitas sesuai vokal|Memilih posisi efektif|Menjaga kelancaran transisi',
      'Rekaman|Menyiapkan suara gitar|Merekam take utuh|Mengevaluasi timing|Memperbaiki bagian bermasalah',
      'Simulasi|Melakukan soundcheck|Menjalankan set tanpa berhenti|Menangani perubahan mendadak|Mengevaluasi penampilan',
      'Proyek akhir|Menyiapkan aransemen sendiri|Mendokumentasikan chart|Menampilkan set repertoar|Merefleksikan pertunjukan'
    ]
  ]
};
export const gradeNames = ['Discovery','Foundation','Development','Intermediate','Advanced','Performance'];
export const curriculum = Object.fromEntries(Object.entries(modules).map(([instrument,grades]) => [
  instrument, grades.map(rows => rows.map(row => { const [title,...skills] = row.split('|'); return {title,skills}; }))
]));
export const challengeIds = Array.from({length:40}, (_,i) => 's' + (i + 1));
export const criteria = [
  ['Technical Skills',25],['Rhythm & Timing',20],['Accuracy',20],
  ['Music Understanding',15],['Musical Expression',10],['Independence',10]
];
export const songs = {
  Piano: [['Mary Had a Little Lamb',0,'Melodi lima nada'],['Ode to Joy',0,'Melodi dan ketukan'],['Amazing Grace',1,'Akor dan dinamika'],['Greensleeves',2,'Birama dan arpeggio'],['Für Elise',3,'Artikulasi dan frase'],['Prelude in E Minor, Op. 28 No. 4',4,'Voicing dan ekspresi'],['Clair de lune',5,'Warna suara dan interpretasi']],
  Gitar: [['Mary Had a Little Lamb',0,'Melodi satu senar'],['Ode to Joy',0,'Melodi dan tempo'],['Amazing Grace',1,'Strumming dan akor'],['Greensleeves',2,'Petikan dan arpeggio'],['Romance Anónimo',3,'Fingerstyle dan melodi'],['Bourrée in E Minor',4,'Pemisahan suara'],['Recuerdos de la Alhambra',5,'Tremolo dan interpretasi']]
};
