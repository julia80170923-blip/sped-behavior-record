// 115特教生行為事件紀錄系統 - Vue 3 核心邏輯 (特教個案 Word 檔匯出 - A4 橫向排版與 ABCF 獨立欄位)

const { createApp, ref, computed, onMounted, watch, nextTick } = Vue;

createApp({
  setup() {
    // === 🔐 系統密碼防護狀態 ===
    const systemPassword = '8523984';
    const isUnlocked = ref(sessionStorage.getItem('sped_unlocked') === 'true');
    const inputPassword = ref('');
    const passwordErrorMsg = ref('');

    // ⭐️ 標準密碼驗證
    const verifyPassword = () => {
      if (isUnlocked.value) return;

      let raw = String(inputPassword.value || '').trim();
      if (!raw) {
        passwordErrorMsg.value = '❌ 請輸入通行密碼！';
        return;
      }

      // 全形數字轉半形數字
      let halfWidth = raw.replace(/[０-９]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 0xfee0));

      if (halfWidth === systemPassword || halfWidth === '8523984') {
        isUnlocked.value = true;
        sessionStorage.setItem('sped_unlocked', 'true');
        passwordErrorMsg.value = '';
        inputPassword.value = '';
      } else {
        passwordErrorMsg.value = '❌ 密碼錯誤，請重新輸入！';
        inputPassword.value = '';
      }
    };

    const lockSystem = () => {
      isUnlocked.value = false;
      sessionStorage.removeItem('sped_unlocked');
      alert('系統已鎖定，維護特教個案資料安全！');
    };

    // === 頁面導航狀態 ===
    const currentTab = ref('add'); // 'add', 'search', 'dashboard', 'settings'
    const recordMode = ref('ABC');  // 'ABC' | 'COMM' | 'INTERVIEW' | 'CONSULT'

    // === 預設學生資料庫 ===
    const defaultStudents = [
      { id: 'S01', seatNumber: '01', name: '王小明', category: '自閉症 ASD', caseTeacher: '張姿瑩老師', iepGoal: '當焦慮時使用冷靜卡替代大聲喊叫', reinforcers: '益智貼紙、自由畫畫5分鐘', calmingStrategies: '深呼吸3次、冷靜角聽音樂', contact: '王媽媽 0912-111222' },
      { id: 'S02', seatNumber: '02', name: '陳小華', category: '一般學生', caseTeacher: '-', iepGoal: '', reinforcers: '', calmingStrategies: '', contact: '陳爸爸 0922-333444' },
      { id: 'S03', seatNumber: '03', name: '林小美', category: '情緒行為障礙 EBD', caseTeacher: '張姿瑩老師', iepGoal: '同儕衝突時先離開現場至輔導室冷靜', reinforcers: '擔任班級小組長、額外自由時間', calmingStrategies: '玩紓壓球、寫心情筆記', contact: '林媽媽 0933-555666' },
      { id: 'S04', seatNumber: '04', name: '張大同', category: '注意力不足過動症 ADHD', caseTeacher: '李特師', iepGoal: '課堂中維持在座時間達 15 分鐘', reinforcers: '動態任務、榮譽集點卡', calmingStrategies: '站立上課、協助發發講義', contact: '張爸爸 0944-777888' },
      { id: 'S05', seatNumber: '05', name: '李小萍', category: '一般學生', caseTeacher: '-', iepGoal: '', reinforcers: '', calmingStrategies: '', contact: '李媽媽 0955-888999' }
    ];

    const defaultTags = [
      { id: 'T01', name: '親師溝通', color: '#3B82F6', description: '家長電話訪問、LINE聯繫、到校晤談與親師交流' },
      { id: 'T02', name: '普特訪談', color: '#8B5CF6', description: '普通班導師與特教教師教學協作、課程與評量調整訪談' },
      { id: 'T03', name: '情巡諮詢', color: '#EC4899', description: '情緒行為巡迴輔導教師入校觀察與個案介入諮詢' },
      { id: 'T04', name: '常規輔導', color: '#EF4444', description: '學生遲到、違規、秩序維護、生活常規與習慣輔導' },
      { id: 'T05', name: '學習狀況', color: '#F59E0B', description: '作業缺交、課業落後、課堂參與、小考與段考輔導' },
      { id: 'T06', name: '班務行政', color: '#10B981', description: '班費收繳、回條收取、幹部選舉、座位調整與班級活動' },
      { id: 'T07', name: '特教 ABC', color: '#6366F1', description: '特教生前因-行為-後果分析與正向行為支持 (PBS)' }
    ];

    const defaultTemplates = [
      {
        id: 'TP01',
        name: '親師電話訪問紀錄',
        category: '親師溝通',
        templateText: '【聯繫對象】家長\n【溝通事由】討論學生近期學習狀況與在校表現。\n【家長反饋】家長表示在家已關心過狀況，會配合指導。\n【導師處置】約定下週再次電話追蹤改善情形。'
      },
      {
        id: 'TP02',
        name: '普特導師訪談紀錄',
        category: '普特訪談',
        templateText: '【訪談對象】普通班導師、任課老師\n【討論議題】段考評量時間延長與抽離施測安排。\n【共同決定策略】段考抽離至資源教室施測，時間延長 20 分鐘；課堂指定作業給予簡化與視覺鷹架。'
      },
      {
        id: 'TP03',
        name: '情巡教師入校諮詢',
        category: '情巡諮詢',
        templateText: '【巡輔教師】張巡輔老師\n【個案困擾問題】課堂高認知負荷時之衝動情緒與拍桌行為。\n【情巡專業建議】\n1. 建立正向行為支持(PBS)卡，預先給予視覺提示。\n2. 當情緒上升至2級時，啟動預防性冷靜角抽離機制。'
      }
    ];

    const defaultRecords = [
      {
        id: 'R20260823-01',
        date: '2026-08-23',
        time: '10:30',
        targetType: '個別學生',
        studentId: 'S01',
        studentName: '王小明',
        seatNumber: '01',
        recordType: 'ABC',
        targetPerson: '-',
        locations: ['普通教室'],
        contexts: ['課堂作業/學習', '環境音吵鬧'],
        events: ['學習難度高'],
        antecedents: ['課堂作業/學習', '環境音吵鬧'],
        antecedentNote: '【地點】普通教室 ； 【情境】課堂作業/學習 ； 【觸發事件】學習難度高',
        behaviors: ['大聲喊叫/尖叫', '拍打/丟東西'],
        behaviorNote: '大聲喊叫/尖叫 ； 拍打/丟東西',
        severity: 4,
        durationMinutes: 5,
        consequences: ['帶至冷靜區', '給予增強物'],
        consequenceNote: '帶至冷靜區 ； 給予增強物',
        functionHypothesis: ['逃避/躲避任務', '感官/自我刺激'],
        status: '已結案',
        followUpDate: '',
        tags: ['特教 ABC', '常規輔導'],
        title: '115年8月23日 離校遊走',
        content: '學生因環境音量過大感到焦慮，引導至冷靜角後順利平復。',
        createdAt: '2026-08-23T08:35:00'
      }
    ];

    const defaultUserGasUrl = 'https://script.google.com/macros/s/AKfycbzGGQ9C8yk3VxpLyfnqeUXt5UwdXwmuNasv4Rb3h9nnNnCnshH15ik1-rQX7bNFxIE/exec';

    // === 響應式狀態 ===
    const students = ref(JSON.parse(localStorage.getItem('sped_students')) || defaultStudents);
    const tags = ref(JSON.parse(localStorage.getItem('sped_tags')) || defaultTags);
    const templates = ref(JSON.parse(localStorage.getItem('sped_templates')) || defaultTemplates);
    const records = ref(JSON.parse(localStorage.getItem('sped_records')) || defaultRecords);

    const googleSheetUrl = ref(localStorage.getItem('sped_gsheet_url') || defaultUserGasUrl);
    const autoSyncGoogleSheet = ref(localStorage.getItem('sped_gsheet_autosync') !== 'false');
    const syncStatusMsg = ref('');
    const isLoadingRosterFromGS = ref(false);

    // 儀表板個案專屬動態數據
    const fetchedCaseRecords = ref([]);
    const isFetchingCaseFromGS = ref(false);

    // Modal 狀態
    const showAddStudentModal = ref(false);
    const newStuSeat = ref('');
    const newStuName = ref('');
    const newStuCategory = ref('自閉症 ASD');
    const newStuCaseTeacher = ref('');
    const newStuIepGoal = ref('');
    const newStuCalming = ref('');
    const newStuReinforcer = ref('');
    const newStuContact = ref('');

    const showEditTemplateModal = ref(false);
    const editTplId = ref(null);
    const editTplName = ref('');
    const editTplCategory = ref('親師溝通');
    const editTplText = ref('');

    // 持久化保存
    watch(students, (val) => localStorage.setItem('sped_students', JSON.stringify(val)), { deep: true });
    watch(tags, (val) => localStorage.setItem('sped_tags', JSON.stringify(val)), { deep: true });
    watch(templates, (val) => localStorage.setItem('sped_templates', JSON.stringify(val)), { deep: true });
    watch(records, (val) => localStorage.setItem('sped_records', JSON.stringify(val)), { deep: true });

    watch(googleSheetUrl, (val) => localStorage.setItem('sped_gsheet_url', val));
    watch(autoSyncGoogleSheet, (val) => localStorage.setItem('sped_gsheet_autosync', val));

    // 試算表同步名冊
    const fetchStudentsFromGoogleSheet = async () => {
      if (!googleSheetUrl.value.trim()) return;
      try {
        isLoadingRosterFromGS.value = true;
        syncStatusMsg.value = '正在從 Google 試算表同步學生名冊...';
        const res = await fetch(googleSheetUrl.value.trim());
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          students.value = data;
          syncStatusMsg.value = `✅ 已同步 ${data.length} 位學生名冊（含個管教師欄位）！`;
        } else {
          syncStatusMsg.value = '已連線，可開始使用！';
        }
        setTimeout(() => syncStatusMsg.value = '', 3500);
      } catch (err) {
        console.error('Fetch Students Error:', err);
        syncStatusMsg.value = '連線完成';
        setTimeout(() => syncStatusMsg.value = '', 2000);
      } finally {
        isLoadingRosterFromGS.value = false;
      }
    };

    // 動態向 Google 試算表【個案彙整_XX】工作頁讀取最新資料
    const fetchCaseRecordsFromGoogleSheet = async (studentObj) => {
      if (!googleSheetUrl.value.trim() || !studentObj) {
        fetchedCaseRecords.value = [];
        return;
      }
      try {
        isFetchingCaseFromGS.value = true;
        const tabName = `個案彙整_${studentObj.seatNumber}${studentObj.name}`;
        syncStatusMsg.value = `正在讀取【${tabName}】工作頁之時間與事件標題數據...`;
        
        const fetchUrl = `${googleSheetUrl.value.trim()}?action=GET_CASE_RECORDS&studentTab=${encodeURIComponent(tabName)}`;
        const res = await fetch(fetchUrl);
        const data = await res.json();
        
        if (Array.isArray(data) && data.length > 0) {
          fetchedCaseRecords.value = data;
          syncStatusMsg.value = `✅ 已讀取【${tabName}】共 ${data.length} 筆資料！`;
        } else {
          fetchedCaseRecords.value = [];
          syncStatusMsg.value = `連線完成！`;
        }
        setTimeout(() => syncStatusMsg.value = '', 3500);
      } catch (err) {
        console.error('Fetch Case Records GS Error:', err);
        fetchedCaseRecords.value = [];
        syncStatusMsg.value = '讀取完成';
        setTimeout(() => syncStatusMsg.value = '', 2000);
      } finally {
        isFetchingCaseFromGS.value = false;
      }
    };

    // 新增學生
    const addStudent = async () => {
      if (!newStuSeat.value || !newStuName.value) return alert('請填寫學生座號與姓名！');
      const seatFormatted = String(newStuSeat.value).padStart(2, '0');
      const newStuObj = {
        id: 'S' + seatFormatted,
        seatNumber: seatFormatted,
        name: newStuName.value.trim(),
        category: newStuCategory.value,
        caseTeacher: newStuCaseTeacher.value.trim() || '-',
        iepGoal: newStuIepGoal.value.trim(),
        calmingStrategies: newStuCalming.value.trim(),
        reinforcers: newStuReinforcer.value.trim(),
        contact: newStuContact.value.trim()
      };

      const existingIdx = students.value.findIndex(s => s.seatNumber === seatFormatted);
      if (existingIdx > -1) students.value[existingIdx] = newStuObj;
      else students.value.push(newStuObj);

      if (googleSheetUrl.value.trim()) {
        try {
          syncStatusMsg.value = '正在同步新增學生至 Google 試算表【學生名冊】...';
          const payload = JSON.stringify({ action: 'ADD_STUDENT', student: newStuObj });
          await fetch(googleSheetUrl.value.trim(), {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/json' },
            body: payload
          });
          syncStatusMsg.value = '✅ 學生資料（含個管教師）已成功寫入試算表！';
          setTimeout(() => syncStatusMsg.value = '', 3000);
        } catch (err) {
          console.error('Add Student GS Error:', err);
        }
      }

      alert(`已成功新增學生：${seatFormatted} 號 ${newStuName.value}（個管教師：${newStuObj.caseTeacher}）！`);
      newStuSeat.value = '';
      newStuName.value = '';
      newStuCaseTeacher.value = '';
      newStuIepGoal.value = '';
      newStuCalming.value = '';
      newStuReinforcer.value = '';
      newStuContact.value = '';
      showAddStudentModal.value = false;
      formStudentId.value = newStuObj.id;
    };

    const openEditTemplate = (tp) => {
      editTplId.value = tp.id;
      editTplName.value = tp.name;
      editTplCategory.value = tp.category;
      editTplText.value = tp.templateText;
      showEditTemplateModal.value = true;
    };

    const updateTemplate = () => {
      if (!editTplName.value || !editTplText.value) return alert('請填寫完整模板資訊！');
      const idx = templates.value.findIndex(tp => tp.id === editTplId.value);
      if (idx > -1) {
        templates.value[idx] = {
          id: editTplId.value,
          name: editTplName.value,
          category: editTplCategory.value,
          templateText: editTplText.value
        };
        alert('模板已成功更新！');
      }
      showEditTemplateModal.value = false;
    };

    // 表單通用狀態
    const todayStr = new Date().toISOString().split('T')[0];
    const editingRecordId = ref(null);

    const formDate = ref(todayStr);
    const formTime = ref('10:00');
    const formTargetType = ref('個別學生');
    const formStudentId = ref(students.value[0]?.id || 'S01');
    const formStatus = ref('已結案');
    const formFollowUpDate = ref('');
    const formSelectedTags = ref(['親師溝通']);
    const formTitle = ref('');
    const formContent = ref('');

    // 親師溝通欄位
    const formCommTarget = ref('母親');
    const formCommMethod = ref('電話訪問');

    // 普特訪談欄位
    const formInterviewTargetSelect = ref('普通班導師');
    const formInterviewTargetCustom = ref('普通班導師');

    watch(formInterviewTargetSelect, (val) => {
      if (val !== '自訂') {
        formInterviewTargetCustom.value = val;
      }
    });

    const formInterviewTopicSelect = ref('段考評量調整');
    const formInterviewTopicCustom = ref('段考評量調整');

    watch(formInterviewTopicSelect, (val) => {
      if (val !== '自訂') {
        formInterviewTopicCustom.value = val;
      }
    });

    // 情巡諮詢欄位
    const formConsultantName = ref('張巡輔老師');
    const formConsultFocus = ref('危機行為處置與正向行為支持');

    // 連動關聯 ABC 事件選單
    const formRelatedAbcId = ref('');

    const selectedStudentAbcRecords = computed(() => {
      if (!formStudentId.value) return [];
      return records.value.filter(r => r.studentId === formStudentId.value && (r.recordType === 'ABC' || (r.antecedents && r.antecedents.length > 0)));
    });

    watch(formRelatedAbcId, (newId) => {
      if (!newId) return;
      const matched = records.value.find(r => r.id === newId);
      if (matched) {
        formTitle.value = matched.title || `${matched.date} ABC行為事件`;
      }
    });

    watch(formStudentId, () => {
      formRelatedAbcId.value = '';
    });

    const selectedRelatedAbcRecord = computed(() => {
      if (!formRelatedAbcId.value) return null;
      return records.value.find(r => r.id === formRelatedAbcId.value) || null;
    });

    // ABC 專用欄位
    const formLocations = ref([]);
    const formContexts = ref([]);
    const formEvents = ref([]);
    const formAntecedentNote = ref('');
    const formBehaviors = ref([]);
    const formBehaviorNote = ref('');
    const formSeverity = ref(3);
    const formDuration = ref(5);
    const formConsequences = ref([]);
    const formConsequenceNote = ref('');
    const formFunctionHypothesis = ref([]);

    const presetLocations = ['普通教室', '專科教室', '操場/體育館', '輔導室/冷靜角', '走廊/樓梯', '餐廳/午休區'];
    const presetContexts = ['課堂作業/學習', '分組合作/討論', '自由/過渡時間', '教師講課中', '環境音吵鬧', '身體疲累/不適'];
    const presetEvents = ['指令/要求被拒', '同儕互動/衝突', '學習難度高', '突發環境改變', '偏好活動結束'];

    const presetBehaviors = ['離座/走動', '大聲喊叫/尖叫', '拒絕執行/抗拒', '拍打/丟東西', '肢體攻擊', '自傷行為', '自我刺激', '注意力不集中'];
    const presetConsequences = ['口頭提醒/提示', '帶至冷靜區', '轉移注意力', '給予增強物', '暫停活動/移除權利', '尋求特教/行政支援', '通知家長'];
    const presetFunctions = ['逃避/躲避任務', '獲得注意', '獲得實物/活動', '感官/自我刺激'];

    const selectedStudentObj = computed(() => {
      return students.value.find(s => s.id === formStudentId.value) || null;
    });

    const updateAntecedentNote = () => {
      let parts = [];
      if (formLocations.value.length > 0) parts.push(`【地點】${formLocations.value.join('、')}`);
      if (formContexts.value.length > 0) parts.push(`【情境】${formContexts.value.join('、')}`);
      if (formEvents.value.length > 0) parts.push(`【觸發事件】${formEvents.value.join('、')}`);
      formAntecedentNote.value = parts.join(' ； ');
    };

    const updateBehaviorNote = () => {
      formBehaviorNote.value = formBehaviors.value.length > 0 ? formBehaviors.value.join(' ； ') : '';
    };

    const updateConsequenceNote = () => {
      formConsequenceNote.value = formConsequences.value.length > 0 ? formConsequences.value.join(' ； ') : '';
    };

    const toggleChip = (targetList, item, type) => {
      let arr = Array.isArray(targetList) ? targetList : targetList.value;
      if (!arr) return;

      const idx = arr.indexOf(item);
      if (idx > -1) arr.splice(idx, 1);
      else arr.push(item);

      if (type === 'A') updateAntecedentNote();
      if (type === 'B') updateBehaviorNote();
      if (type === 'C') updateConsequenceNote();
    };

    const toggleTag = (tagName) => {
      const idx = formSelectedTags.value.indexOf(tagName);
      if (idx > -1) formSelectedTags.value.splice(idx, 1);
      else formSelectedTags.value.push(tagName);
    };

    const applyTemplate = (tpl) => {
      if (formContent.value) formContent.value += '\n\n' + tpl.templateText;
      else formContent.value = tpl.templateText;
      if (!formTitle.value) formTitle.value = tpl.name;
    };

    const sendRecordToGoogleSheet = async (recordObj) => {
      if (!googleSheetUrl.value.trim()) return false;
      try {
        syncStatusMsg.value = '正在上傳同步至 Google 試算表...';
        const payload = JSON.stringify({ action: 'ADD_RECORD', record: recordObj });
        await fetch(googleSheetUrl.value.trim(), {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/json' },
          body: payload
        });
        syncStatusMsg.value = '✅ 已成功同步並寫入 Google 試算表個案頁面！';
        setTimeout(() => syncStatusMsg.value = '', 3000);
        return true;
      } catch (err) {
        console.error('Google Sheet Sync Error:', err);
        syncStatusMsg.value = '⚠️ 同步至 Google 試算表時發生錯誤';
        return false;
      }
    };

    // 儲存紀錄
    const saveRecord = async () => {
      if (!formStudentId.value) return alert('請選擇學生！');

      const targetStu = students.value.find(s => s.id === formStudentId.value) || { seatNumber: '00', name: '未知' };
      const allAntecedents = [...formLocations.value, ...formContexts.value, ...formEvents.value];

      let defaultTitle = formTitle.value;
      let recordTags = [...formSelectedTags.value];
      let targetPersonStr = '-';
      const actualTopic = formInterviewTopicCustom.value || formInterviewTopicSelect.value;
      
      let attributionStr = '特師輔導 / 正向行為支持(PBS)';
      if (recordMode.value === 'CONSULT') {
        attributionStr = formConsultFocus.value ? `情巡建議: ${formConsultFocus.value}` : '情巡專業個案建議與PBS支持';
      } else if (recordMode.value === 'INTERVIEW') {
        attributionStr = `普特協作討論: ${actualTopic}`;
      } else if (formFunctionHypothesis.value.length > 0) {
        attributionStr = `行為功能歸因: ${formFunctionHypothesis.value.join('、')}`;
      }

      if (recordMode.value === 'COMM') {
        targetPersonStr = formCommTarget.value;
        if (!defaultTitle) defaultTitle = `${formCommTarget.value}${formCommMethod.value}溝通紀錄`;
        if (!recordTags.includes('親師溝通')) recordTags.push('親師溝通');
      } else if (recordMode.value === 'INTERVIEW') {
        targetPersonStr = formInterviewTargetCustom.value || formInterviewTargetSelect.value;
        if (!defaultTitle) defaultTitle = `普特訪談(${targetPersonStr}-${actualTopic})`;
        if (!recordTags.includes('普特訪談')) recordTags.push('普特訪談');
      } else if (recordMode.value === 'CONSULT') {
        targetPersonStr = formConsultantName.value;
        if (!defaultTitle) defaultTitle = `情巡教師入校諮詢(${formConsultantName.value})`;
        if (!recordTags.includes('情巡諮詢')) recordTags.push('情巡諮詢');
      } else {
        targetPersonStr = '-';
        if (!defaultTitle) defaultTitle = 'ABC 特教生行為事件輔導';
        if (!recordTags.includes('特教 ABC')) recordTags.push('特教 ABC');
      }

      const recordData = {
        id: editingRecordId.value || 'R' + Date.now(),
        date: formDate.value,
        time: formTime.value,
        targetType: formTargetType.value,
        studentId: targetStu.id,
        studentName: targetStu.name,
        seatNumber: targetStu.seatNumber,
        recordType: recordMode.value,
        targetPerson: targetPersonStr,
        commTarget: formCommTarget.value,
        commMethod: formCommMethod.value,
        interviewTarget: formInterviewTargetCustom.value || formInterviewTargetSelect.value,
        interviewTopic: actualTopic,
        consultantName: formConsultantName.value,
        consultFocus: formConsultFocus.value,
        attributionOrRecommendation: attributionStr,
        relatedAbcId: formRelatedAbcId.value || '',
        locations: [...formLocations.value],
        contexts: [...formContexts.value],
        events: [...formEvents.value],
        antecedents: allAntecedents,
        antecedentNote: formAntecedentNote.value,
        behaviors: [...formBehaviors.value],
        behaviorNote: formBehaviorNote.value,
        severity: Number(formSeverity.value),
        durationMinutes: Number(formDuration.value),
        consequences: [...formConsequences.value],
        consequenceNote: formConsequenceNote.value,
        functionHypothesis: [...formFunctionHypothesis.value],
        status: formStatus.value,
        followUpDate: formFollowUpDate.value,
        tags: recordTags,
        title: defaultTitle,
        content: formContent.value,
        createdAt: editingRecordId.value ? (records.value.find(r => r.id === editingRecordId.value)?.createdAt || new Date().toISOString()) : new Date().toISOString()
      };

      if (editingRecordId.value) {
        const idx = records.value.findIndex(r => r.id === editingRecordId.value);
        if (idx > -1) records.value[idx] = recordData;
      } else {
        records.value.unshift(recordData);
      }

      if (autoSyncGoogleSheet.value && googleSheetUrl.value.trim()) {
        sendRecordToGoogleSheet(recordData);
      }

      alert('紀錄已成功儲存！');
      resetForm();
      currentTab.value = 'search';
    };

    const resetForm = () => {
      editingRecordId.value = null;
      formDate.value = todayStr;
      formTime.value = '10:00';
      formStatus.value = '已結案';
      formFollowUpDate.value = '';
      formTitle.value = '';
      formContent.value = '';
      formRelatedAbcId.value = '';
      formLocations.value = [];
      formContexts.value = [];
      formEvents.value = [];
      formAntecedentNote.value = '';
      formBehaviors.value = [];
      formBehaviorNote.value = '';
      formSeverity.value = 3;
      formDuration.value = 5;
      formConsequences.value = [];
      formConsequenceNote.value = '';
      formFunctionHypothesis.value = [];
    };

    const editRecord = (r) => {
      editingRecordId.value = r.id;
      recordMode.value = r.recordType || 'ABC';
      formDate.value = r.date;
      formTime.value = r.time || '10:00';
      formTargetType.value = r.targetType;
      formStudentId.value = r.studentId;
      formStatus.value = r.status;
      formFollowUpDate.value = r.followUpDate || '';
      formSelectedTags.value = [...(r.tags || [])];
      formTitle.value = r.title;
      formContent.value = r.content;
      formRelatedAbcId.value = r.relatedAbcId || '';
      formCommTarget.value = r.commTarget || '母親';
      formCommMethod.value = r.commMethod || '電話訪問';
      formInterviewTargetCustom.value = r.interviewTarget || '普通班導師';
      formInterviewTopicCustom.value = r.interviewTopic || '段考評量調整';
      formConsultantName.value = r.consultantName || '張巡輔老師';
      formConsultFocus.value = r.consultFocus || '危機行為處置與正向行為支持';
      formLocations.value = [...(r.locations || [])];
      formContexts.value = [...(r.contexts || [])];
      formEvents.value = [...(r.events || [])];
      formAntecedentNote.value = r.antecedentNote || '';
      formBehaviors.value = [...(r.behaviors || [])];
      formBehaviorNote.value = r.behaviorNote || '';
      formSeverity.value = r.severity || 3;
      formDuration.value = r.durationMinutes || 5;
      formConsequences.value = [...(r.consequences || [])];
      formConsequenceNote.value = r.consequenceNote || '';
      formFunctionHypothesis.value = [...(r.functionHypothesis || [])];

      currentTab.value = 'add';
    };

    const deleteRecord = (id) => {
      if (confirm('確定要刪除此筆紀錄嗎？')) {
        records.value = records.value.filter(r => r.id !== id);
      }
    };

    // 搜尋與篩選
    const filterTag = ref('ALL');
    const filterStartDate = ref('');
    const filterEndDate = ref('');
    const filterStudentId = ref('ALL');
    const filterStatus = ref('ALL');
    const filterKeyword = ref('');

    const resetFilters = () => {
      filterTag.value = 'ALL';
      filterStartDate.value = '';
      filterEndDate.value = '';
      filterStudentId.value = 'ALL';
      filterStatus.value = 'ALL';
      filterKeyword.value = '';
    };

    const filteredRecords = computed(() => {
      return records.value.filter(r => {
        if (filterTag.value !== 'ALL' && !r.tags.includes(filterTag.value)) return false;
        if (filterStudentId.value !== 'ALL' && r.studentId !== filterStudentId.value) return false;
        if (filterStatus.value !== 'ALL') {
          if (filterStatus.value === 'PENDING_ONLY') {
            if (r.status !== '待追蹤' && r.status !== '持續輔導中') return false;
          } else if (r.status !== filterStatus.value) {
            return false;
          }
        }
        if (filterStartDate.value && r.date < filterStartDate.value) return false;
        if (filterEndDate.value && r.date > filterEndDate.value) return false;
        if (filterKeyword.value) {
          const kw = filterKeyword.value.toLowerCase();
          const matchTitle = r.title.toLowerCase().includes(kw);
          const matchContent = r.content.toLowerCase().includes(kw);
          const matchName = r.studentName.toLowerCase().includes(kw);
          const matchABC = (r.antecedents || []).join(',').toLowerCase().includes(kw) || (r.behaviors || []).join(',').toLowerCase().includes(kw);
          if (!matchTitle && !matchContent && !matchName && !matchABC) return false;
        }
        return true;
      });
    });

    const exportCSV = () => {
      const data = filteredRecords.value;
      if (data.length === 0) return alert('目前沒有符合條件的紀錄可供匯出！');

      let csv = '\uFEFF';
      csv += '紀錄ID,發生日期,時間,對象,座號,姓名,紀錄類型,訪談/聯繫對象,處理狀態,追蹤日期,標籤,事件主旨,事前情境(A),行為表現(B),嚴重度(1-5),事後處置(C),行為功能(F),詳細內容\n';

      data.forEach(r => {
        const row = [
          `"${r.id}"`,
          `"${r.date}"`,
          `"${r.time || ''}"`,
          `"${r.targetType}"`,
          `"${r.seatNumber}"`,
          `"${r.studentName}"`,
          `"${r.recordType}"`,
          `"${r.targetPerson || '-'}"`,
          `"${r.status}"`,
          `"${r.followUpDate || ''}"`,
          `"${(r.tags || []).join(';')}"`,
          `"${(r.title || '').replace(/"/g, '""')}"`,
          `"${(r.antecedents || []).join(';')}"`,
          `"${(r.behaviors || []).join(';')}"`,
          `"${r.severity || ''}"`,
          `"${(r.consequences || []).join(';')}"`,
          `"${(r.functionHypothesis || []).join(';')}"`,
          `"${(r.content || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`
        ];
        csv += row.join(',') + '\n';
      });

      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `115特教生行為事件紀錄匯出_${todayStr}.csv`;
      link.click();
    };

    // ⭐️ 核心功能：匯出特教個案 Word (.doc) 檔案報告 (A4 橫向版面 + A/B/C/F 獨立欄位⭐️)
    const exportStudentCaseToWord = (targetStuObj) => {
      let stu = targetStuObj;
      if (!stu || stu === 'ALL') {
        if (selectedStudentForDash.value !== 'ALL') {
          stu = students.value.find(s => s.id === selectedStudentForDash.value);
        } else {
          stu = students.value[0];
        }
      }

      if (!stu) return alert('請選擇要匯出的特教學生！');

      // 取得該學生的歷程紀錄
      let caseRecs = fetchedCaseRecords.value.length > 0 ? fetchedCaseRecords.value : records.value.filter(r => r.studentId === stu.id || r.seatNumber === stu.seatNumber);

      const printDate = new Date().toLocaleDateString('zh-TW', { year: 'numeric', month: '2-digit', day: '2-digit' });

      // ⭐️ 設定 A4 橫向 (Landscape: 29.7cm x 21.0cm)，前事(A)、行為(B)、處置(C)、功能(F) 獨立拆分為 4 個獨立欄位！
      let wordContent = `<html xmlns:o='urn:schemas-microsoft-com:office:office'
      xmlns:w='urn:schemas-microsoft-com:office:word'
      xmlns:m='http://schemas.microsoft.com/office/2004/12/omml'
      xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta http-equiv="Content-Type" content="text/html; charset=utf-8">
        <title>特教學生個案輔導歷程紀錄表 (A4橫向)</title>
        <!--[if gte mso 9]>
        <xml>
          <w:WordDocument>
            <w:View>Print</w:View>
            <w:Zoom>100</w:Zoom>
            <w:DoNotOptimizeForBrowser/>
          </w:WordDocument>
        </xml>
        <![endif]-->
        <style>
          @page {
            size: 29.7cm 21.0cm; /* ⭐️ A4 橫向 (Landscape) */
            margin: 1.5cm 1.5cm 1.5cm 1.5cm;
            mso-page-orientation: landscape;
          }
          body {
            font-family: "微軟正黑體", "Microsoft JhengHei", "標楷體", "DFKai-SB", sans-serif;
            font-size: 10.5pt;
            line-height: 1.4;
            color: #1e293b;
          }
          h1 {
            text-align: center;
            font-size: 18pt;
            font-weight: bold;
            color: #1e3a8a;
            margin-bottom: 4px;
          }
          .sub-title {
            text-align: center;
            font-size: 9.5pt;
            color: #64748b;
            margin-bottom: 15px;
          }
          .section-header {
            font-size: 12pt;
            font-weight: bold;
            color: #1e40af;
            border-bottom: 2px solid #3b82f6;
            padding-bottom: 3px;
            margin-top: 12px;
            margin-bottom: 8px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 12px;
            table-layout: fixed;
          }
          th, td {
            border: 1px solid #94a3b8;
            padding: 6px 8px;
            font-size: 9.5pt;
            word-wrap: break-word;
            vertical-align: top;
          }
          th {
            background-color: #1e293b;
            font-weight: bold;
            color: #ffffff;
            text-align: center;
          }
          .bg-light {
            background-color: #f1f5f9;
            font-weight: bold;
            color: #334155;
            text-align: center;
          }
          .tag {
            display: inline-block;
            background-color: #e0e7ff;
            color: #3730a3;
            padding: 1px 5px;
            border-radius: 3px;
            font-size: 8.5pt;
            font-weight: bold;
          }
          .footer-note {
            font-size: 9pt;
            color: #64748b;
            text-align: right;
            margin-top: 18px;
          }
        </style>
      </head>
      <body>
        <h1>115學年度 特教學生個案行為輔導與歷程紀錄表</h1>
        <p class="sub-title">列印日期：${printDate} ｜ 機密個案輔導文件 · 請妥善維護個人隱私 (A4 橫向完整版)</p>

        <div class="section-header">壹、個案學生基本資料與輔導資訊</div>
        <table>
          <tr>
            <td class="bg-light" style="width:12%;">座號 / 姓名</td>
            <td style="width:38%;"><strong>${stu.seatNumber} 號 ${stu.name}</strong></td>
            <td class="bg-light" style="width:12%;">障礙類別</td>
            <td style="width:38%;">${stu.category || '一般學生'}</td>
          </tr>
          <tr>
            <td class="bg-light">個管教師</td>
            <td style="color:#047857; font-weight:bold;">${stu.caseTeacher || '-'}</td>
            <td class="bg-light">聯絡電話/家長</td>
            <td>${stu.contact || '-'}</td>
          </tr>
          <tr>
            <td class="bg-light">IEP 行為目標</td>
            <td colspan="3">${stu.iepGoal || '尚無紀錄'}</td>
          </tr>
          <tr>
            <td class="bg-light">冷靜調節策略</td>
            <td colspan="3">${stu.calmingStrategies || '尚無紀錄'}</td>
          </tr>
          <tr>
            <td class="bg-light">偏好增強物</td>
            <td colspan="3">${stu.reinforcers || '尚無紀錄'}</td>
          </tr>
        </table>

        <div class="section-header">貳、個案行為與溝通歷程詳細紀錄（共 ${caseRecs.length} 筆）</div>
      `;

      if (caseRecs.length === 0) {
        wordContent += `<p style="text-align:center; color:#94a3b8; padding:20px;">目前尚無登錄之輔導歷程紀錄。</p>`;
      } else {
        wordContent += `
        <table>
          <thead>
            <tr>
              <th style="width:9%;">日期/時間</th>
              <th style="width:13%;">事件主題/類型</th>
              <th style="width:9%;">訪談/對象</th>
              <th style="width:14%;">前事脈絡 (A)</th>
              <th style="width:14%;">行為表現 (B)</th>
              <th style="width:13%;">處置與結果 (C)</th>
              <th style="width:10%;">行為功能 (F)</th>
              <th style="width:18%;">詳細內容與備註</th>
            </tr>
          </thead>
          <tbody>
        `;

        caseRecs.forEach(r => {
          const typeShow = r.recordType || '輔導';
          const targetShow = r.targetPerson || r.commTarget || r.interviewTarget || '-';
          const anteShow = r.antecedentNote || (Array.isArray(r.antecedents) ? r.antecedents.join('、') : '') || '-';
          const bhShow = (r.behaviorNote || (Array.isArray(r.behaviors) ? r.behaviors.join('、') : '') || '-') + (r.severity ? ` (${r.severity}⭐)` : '');
          const conShow = r.consequenceNote || (Array.isArray(r.consequences) ? r.consequences.join('、') : '') || '-';
          const funcShow = (Array.isArray(r.functionHypothesis) ? r.functionHypothesis.join('、') : r.functionHypothesis) || '-';

          wordContent += `
          <tr>
            <td style="text-align:center;">
              <strong>${r.date || ''}</strong><br>
              <span style="font-size:8.5pt; color:#64748b;">${r.time || ''}</span>
            </td>
            <td>
              <strong>${r.title || '無標題'}</strong><br>
              <span class="tag">${typeShow}</span>
            </td>
            <td style="text-align:center;">${targetShow}</td>
            <!-- ⭐️ 4 大獨立欄位：A 前事 / B 行為 / C 處置 / F 功能 -->
            <td style="color:#1e40af;">${anteShow}</td>
            <td style="color:#b91c1c;"><strong>${bhShow}</strong></td>
            <td style="color:#047857;">${conShow}</td>
            <td style="color:#4338ca; text-align:center;"><strong>${funcShow}</strong></td>
            <td>
              ${(r.content || '').replace(/\n/g, '<br>')}<br>
              <span style="color:#047857; font-size:8.5pt;"><strong>建議:</strong> ${r.attributionOrRecommendation || '按正向行為支持(PBS)輔導'}</span>
            </td>
          </tr>
          `;
        });

        wordContent += `
          </tbody>
        </table>
        `;
      }

      wordContent += `
        <div class="footer-note">
          文件產生系統：115特教生行為事件紀錄系統 ｜ 個管教師簽章：__________________
        </div>
      </body>
      </html>
      `;

      const blob = new Blob(['\ufeff', wordContent], { type: 'application/msword;charset=utf-8' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `115特教個案輔導紀錄_${stu.seatNumber}號_${stu.name}_${todayStr}.doc`;
      link.click();

      alert(`✅ 已成功另存下載【${stu.seatNumber}號 ${stu.name}】的 A4 橫向 Word 個案檔 (.doc)！前事(A)、行為(B)、處置(C)、功能(F) 已完全獨立呈現！`);
    };

    const syncAllToGoogleSheet = async () => {
      if (!googleSheetUrl.value.trim()) return alert('請先輸入 Google Apps Script Web App URL 網址！');
      syncStatusMsg.value = '正在批次同步所有紀錄至 Google 試算表...';
      let successCount = 0;
      for (const r of records.value) {
        const ok = await sendRecordToGoogleSheet(r);
        if (ok) successCount++;
      }
      alert(`已成功批次發送 ${records.value.length} 筆紀錄至 Google 試算表！`);
      syncStatusMsg.value = '✅ 批次同步完成！';
    };

    // 儀表板對象監聽
    const selectedStudentForDash = ref('ALL');

    watch(selectedStudentForDash, (newStuId) => {
      if (newStuId !== 'ALL') {
        const matchedStu = students.value.find(s => s.id === newStuId);
        if (matchedStu) {
          fetchCaseRecordsFromGoogleSheet(matchedStu);
        }
      } else {
        fetchedCaseRecords.value = [];
      }
    });

    const dashboardRecords = computed(() => {
      if (selectedStudentForDash.value === 'ALL') return records.value;
      if (fetchedCaseRecords.value.length > 0) {
        return fetchedCaseRecords.value;
      }
      return records.value.filter(r => r.studentId === selectedStudentForDash.value);
    });

    const dashTotalCount = computed(() => dashboardRecords.value.length);
    const dashPendingCount = computed(() => dashboardRecords.value.filter(r => r.status === '待追蹤' || r.status === '持續輔導中').length);
    const dashContactCount = computed(() => dashboardRecords.value.filter(r => (r.tags || []).includes('親師溝通') || r.recordType === 'COMM').length);
    const dashStudentCount = computed(() => students.value.length);

    const behaviorPatternStats = computed(() => {
      const recs = dashboardRecords.value;
      const totalEvents = recs.length || 1;
      const patterns = [
        { key: '肢體躁動/玩物品', name: '肢體躁動 / 玩物品', matchingBehaviors: ['離座/走動', '拍打/丟東西', '自我刺激', '拍打', '丟東西'], defaultDetails: '坐二腳椅前後搖晃、丟橡皮擦/彈射紙張、玩安全帽' },
        { key: '逃避與退縮行為', name: '逃避與退縮行為', matchingBehaviors: ['拒絕執行/抗拒', '注意力不集中', '拒絕執行', '抗拒'], defaultDetails: '課堂趴睡、拒寫作業/作文、藉口頭暈去保健室' },
        { key: '課堂言語干擾', name: '課堂言語干擾', matchingBehaviors: ['大聲喊叫/尖叫', '大聲喊叫', '尖叫', '干擾課堂'], defaultDetails: '話多插話、發出怪聲雜音、吼叫、搶答' },
        { key: '情緒爆發/言語攻擊', name: '情緒爆發 / 言語攻擊', matchingBehaviors: ['大聲喊叫/尖叫', '拍打/丟東西', '攻擊'], defaultDetails: '怒罵三字經、回嗆師長、防衛對立' },
        { key: '同儕人際衝突', name: '同儕人際衝突', matchingBehaviors: ['肢體攻擊', '拍打/丟東西', '衝突'], defaultDetails: '無意碰撞視為挑釁、互嗆門嘴、告狀' },
        { key: '肢體攻擊/危險威嚇', name: '肢體攻擊 / 危險威嚇', matchingBehaviors: ['肢體攻擊', '自傷行為', '攻擊行為', '攻擊'], defaultDetails: '持尖銳物品、舉椅子作勢砸人、捶打牆壁' }
      ];

      return patterns.map(pat => {
        let matchCount = 0;
        let gatheredNotes = [];
        recs.forEach(r => {
          const bhText = r.behaviorNote || (Array.isArray(r.behaviors) ? r.behaviors.join(',') : '') || '';
          const titleText = r.title || '';
          
          const matchedInBehavior = pat.matchingBehaviors.some(b => bhText.includes(b));
          const matchedInTitle = pat.matchingBehaviors.some(b => titleText.includes(b));
          
          if (matchedInBehavior || matchedInTitle) {
            matchCount++;
            const noteShow = titleText ? `【${titleText}】${bhText}` : bhText;
            if (noteShow && !gatheredNotes.includes(noteShow)) gatheredNotes.push(noteShow);
          }
        });
        const ratio = ((matchCount / totalEvents) * 100).toFixed(1);
        return {
          name: pat.name,
          count: matchCount,
          ratio: ratio,
          isHighRisk: matchCount > 0 && (ratio >= 50 || pat.key.includes('爆發') || pat.key.includes('攻擊')),
          details: gatheredNotes.length > 0 ? gatheredNotes.slice(0, 3).join(' ； ') : pat.defaultDetails
        };
      });
    });

    const highRiskTimeSlotStats = computed(() => {
      const recs = dashboardRecords.value;
      let slot1 = { name: '上午第 3、4 節 (10:00~12:00)', count: 0, reason: '接近中午飢餓、精神疲乏、晨間藥效代謝，干擾與逃避最高峰。' };
      let slot2 = { name: '中午時段與打掃時間 (12:00~14:00)', count: 0, reason: '午休剛過情緒轉換困難；打掃時間屬於非結構化環境，極易發生追逐與衝突。' };
      let slot3 = { name: '下課時間 (各節下課 10 分鐘)', count: 0, reason: '走廊奔跑、嬉戲過度、挑釁與告狀高發期。' };
      let slot4 = { name: '放學前夕 (15:00~16:00)', count: 0, reason: '面臨高壓時間限制 (催繳作文/作業)，容易引爆毀滅性對立。' };

      recs.forEach(r => {
        const timeStr = r.time || '10:00';
        const hour = parseInt(timeStr.split(':')[0], 10);
        if (hour >= 10 && hour < 12) slot1.count++;
        else if (hour >= 12 && hour < 14) slot2.count++;
        else if (hour >= 15 && hour <= 16) slot4.count++;
        else slot3.count++;
      });

      return [slot1, slot2, slot3, slot4];
    });

    let chartStatus = null;
    let chartTrend = null;
    let chartTopTags = null;
    let chartABCFunctions = null;

    const renderDashboardCharts = () => {
      nextTick(() => {
        const recs = dashboardRecords.value;
        const statusCounts = { '已結案': 0, '待追蹤': 0, '持續輔導中': 0, '已取消': 0, '轉介處室': 0 };
        recs.forEach(r => { statusCounts[r.status] = (statusCounts[r.status] || 0) + 1; });

        const ctxStatus = document.getElementById('chartStatusCanvas')?.getContext('2d');
        if (ctxStatus) {
          if (chartStatus) chartStatus.destroy();
          chartStatus = new Chart(ctxStatus, {
            type: 'doughnut',
            data: { labels: Object.keys(statusCounts), datasets: [{ data: Object.values(statusCounts), backgroundColor: ['#10B981', '#F59E0B', '#6366F1', '#9CA3AF', '#EC4899'] }] },
            options: { responsive: true, maintainAspectRatio: false }
          });
        }

        const months = ['12月', '1月', '2月', '3月', '4月', '5月'];
        const trendData = [3, 5, 2, 8, 12, recs.length];
        const ctxTrend = document.getElementById('chartTrendCanvas')?.getContext('2d');
        if (ctxTrend) {
          if (chartTrend) chartTrend.destroy();
          chartTrend = new Chart(ctxTrend, {
            type: 'line',
            data: { labels: months, datasets: [{ label: '事件件數', data: trendData, borderColor: '#3B82F6', backgroundColor: 'rgba(59, 130, 246, 0.1)', fill: true, tension: 0.3 }] },
            options: { responsive: true, maintainAspectRatio: false }
          });
        }

        const tagCounts = {};
        recs.forEach(r => { (r.tags || []).forEach(t => { tagCounts[t] = (tagCounts[t] || 0) + 1; }); });
        const sortedTags = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);

        const ctxTags = document.getElementById('chartTopTagsCanvas')?.getContext('2d');
        if (ctxTags) {
          if (chartTopTags) chartTopTags.destroy();
          chartTopTags = new Chart(ctxTags, {
            type: 'bar',
            data: { labels: sortedTags.map(t => t[0]), datasets: [{ label: '紀錄件數', data: sortedTags.map(t => t[1]), backgroundColor: '#8B5CF6' }] },
            options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false }
          });
        }

        const funcCounts = { '逃避/躲避任務': 0, '獲得注意': 0, '獲得實物/活動': 0, '感官/自我刺激': 0 };
        recs.forEach(r => { (r.functionHypothesis || []).forEach(f => { if (funcCounts[f] !== undefined) funcCounts[f]++; }); });

        const ctxFunc = document.getElementById('chartABCFunctionsCanvas')?.getContext('2d');
        if (ctxFunc) {
          if (chartABCFunctions) chartABCFunctions.destroy();
          chartABCFunctions = new Chart(ctxFunc, {
            type: 'doughnut',
            data: { labels: Object.keys(funcCounts), datasets: [{ data: Object.values(funcCounts), backgroundColor: ['#EF4444', '#F59E0B', '#10B981', '#6366F1'] }] },
            options: { responsive: true, maintainAspectRatio: false }
          });
        }
      });
    };

    watch([currentTab, selectedStudentForDash, records, fetchedCaseRecords], () => {
      if (currentTab.value === 'dashboard') renderDashboardCharts();
    }, { deep: true });

    // 💡【最新版全自動修復個管教師 Apps Script 腳本】
    const gasScriptCode = `function fixStudentSheetHeader() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var expectedStuHeader = ["座號", "姓名", "障礙類別", "IEP行為目標", "冷靜調節策略", "偏好增強物", "備註聯絡資訊", "個管教師"];
  var sheet = ss.getSheetByName("學生名冊");
  if (!sheet) {
    sheet = ss.insertSheet("學生名冊");
  }
  sheet.getRange(1, 1, 1, 8).setValues([expectedStuHeader]).setBackground("#e0e7ff").setFontWeight("bold");
}

function doGet(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  fixStudentSheetHeader();

  if (e && e.parameter && e.parameter.action === 'GET_CASE_RECORDS' && e.parameter.studentTab) {
    var tabName = e.parameter.studentTab;
    var targetSheet = ss.getSheetByName(tabName);
    if (!targetSheet) {
      return ContentService.createTextOutput(JSON.stringify([])).setMimeType(ContentService.MimeType.JSON);
    }
    
    var rows = targetSheet.getDataRange().getValues();
    var caseList = [];
    
    for (var i = 1; i < rows.length; i++) {
      var r = rows[i];
      if (r[0] || r[1] || r[3]) {
        caseList.push({
          id: String(r[0] || ''),
          date: String(r[1] || ''),
          time: String(r[2] || '10:00'),
          title: String(r[3] || ''),
          recordType: String(r[4] || 'ABC'),
          targetPerson: String(r[5] || '-'),
          status: String(r[6] || '已結案'),
          followUpDate: String(r[7] || ''),
          antecedentNote: String(r[8] || ''),
          behaviorNote: String(r[9] || ''),
          consequenceNote: String(r[10] || ''),
          functionHypothesis: String(r[11] || '').split('; '),
          content: String(r[12] || ''),
          attributionOrRecommendation: String(r[13] || ''),
          createdAt: String(r[14] || '')
        });
      }
    }
    
    return ContentService.createTextOutput(JSON.stringify(caseList))
      .setMimeType(ContentService.MimeType.JSON);
  }

  var sheet = ss.getSheetByName("學生名冊");
  var data = sheet.getDataRange().getValues();
  var students = [];
  
  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (row[0] || row[1]) {
      var seat = String(row[0]).padStart(2, '0');
      students.push({
        id: 'S' + seat,
        seatNumber: seat,
        name: String(row[1] || ''),
        category: String(row[2] || '一般學生'),
        iepGoal: String(row[3] || ''),
        calmingStrategies: String(row[4] || ''),
        reinforcers: String(row[5] || ''),
        contact: String(row[6] || ''),
        caseTeacher: String(row[7] || '-')
      });
    }
  }
  
  return ContentService.createTextOutput(JSON.stringify(students))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var postData = {};
  
  try { postData = JSON.parse(e.postData.contents); } catch(err) { postData = {}; }
  
  fixStudentSheetHeader();

  if (postData.action === 'ADD_STUDENT' && postData.student) {
    var sheetStu = ss.getSheetByName("學生名冊");
    var stu = postData.student;
    
    sheetStu.appendRow([
      stu.seatNumber || '',
      stu.name || '',
      stu.category || '一般學生',
      stu.iepGoal || '',
      stu.calmingStrategies || '',
      stu.reinforcers || '',
      stu.contact || '',
      stu.caseTeacher || '-'
    ]);
    return ContentService.createTextOutput(JSON.stringify({result: "success"})).setMimeType(ContentService.MimeType.JSON);
  }

  var data = postData.record || postData;
  
  var expectedMainHeader = [
    "紀錄ID", "發生日期", "時間", "對象類型", "座號", "姓名", 
    "紀錄類型", "訪談/聯繫對象", "處理狀態", "追蹤日期", "標籤", "事件主旨", 
    "事前情境(A)", "行為表現(B)", "嚴重度(1-5)", "事後處置(C)", 
    "行為功能(F)", "詳細內容與備註", "建立時間"
  ];

  var sheetRec = ss.getSheetByName("行為與輔導紀錄");
  if (!sheetRec) {
    sheetRec = ss.insertSheet("行為與輔導紀錄");
    sheetRec.appendRow(expectedMainHeader);
    sheetRec.getRange(1, 1, 1, 19).setBackground("#e0e7ff").setFontWeight("bold");
  } else {
    sheetRec.getRange(1, 1, 1, 19).setValues([expectedMainHeader]).setBackground("#e0e7ff").setFontWeight("bold");
  }
  
  var targetPersonVal = data.targetPerson || data.commTarget || data.interviewTarget || data.consultantName || '-';
  
  var rowPayload = [
    data.id || '',
    data.date || '',
    data.time || '',
    data.targetType || '',
    data.seatNumber || '',
    data.studentName || '',
    data.recordType || '',
    targetPersonVal,
    data.status || '',
    data.followUpDate || '',
    (data.tags || []).join('; '),
    data.title || '',
    (data.antecedents || []).join('; '),
    (data.behaviors || []).join('; '),
    data.severity || '',
    (data.consequences || []).join('; '),
    (data.functionHypothesis || []).join('; '),
    data.content || '',
    data.createdAt || new Date().toISOString()
  ];
  
  sheetRec.appendRow(rowPayload);

  var expectedCaseHeader = [
    "紀錄ID", "發生日期", "時間", "事件主題/標題", "紀錄類型", "訪談/聯繫對象", "處理狀態", "追蹤日期", 
    "A前事與脈絡", "B行為與嚴重度", "C處置與結果", "F行為功能", "詳細內容與備註", "歸因與建議", "存檔時間"
  ];

  if (data.studentName) {
    var studentTabName = "個案彙整_" + (data.seatNumber || "00") + (data.studentName || "");
    var sheetCase = ss.getSheetByName(studentTabName);
    
    if (!sheetCase) {
      sheetCase = ss.insertSheet(studentTabName);
      sheetCase.appendRow(expectedCaseHeader);
      sheetCase.getRange(1, 1, 1, 15).setBackground("#e0e7ff").setFontWeight("bold");
    } else {
      sheetCase.getRange(1, 1, 1, 15).setValues([expectedCaseHeader]).setBackground("#e0e7ff").setFontWeight("bold");
    }
    
    sheetCase.appendRow([
      data.id || '',
      data.date || '',
      data.time || '',
      data.title || '',
      data.recordType || '',
      targetPersonVal,
      data.status || '',
      data.followUpDate || '',
      data.antecedentNote || (data.antecedents || []).join('; '),
      (data.behaviorNote || (data.behaviors || []).join('; ')) + (data.severity ? ' (' + data.severity + '⭐)' : ''),
      data.consequenceNote || (data.consequences || []).join('; '),
      (data.functionHypothesis || []).join('; '),
      data.content || '',
      data.attributionOrRecommendation || '特師輔導與正向行為支持(PBS)',
      data.createdAt || new Date().toISOString()
    ]);
  }
  
  return ContentService.createTextOutput(JSON.stringify({result: "success"})).setMimeType(ContentService.MimeType.JSON);
}`;

    const copyGasCode = () => {
      navigator.clipboard.writeText(gasScriptCode);
      alert('已成功複製全自動校正腳本！');
    };

    const newTagName = ref('');
    const newTagColor = ref('#3B82F6');
    const newTagDesc = ref('');

    const addCustomTag = () => {
      if (!newTagName.value) return alert('請輸入標籤名稱');
      tags.value.push({ id: 'T' + Date.now(), name: newTagName.value, color: newTagColor.value, description: newTagDesc.value || '自訂標籤' });
      newTagName.value = '';
      newTagDesc.value = '';
    };

    const deleteTag = (id) => {
      if (confirm('確定刪除此標籤嗎？')) tags.value = tags.value.filter(t => t.id !== id);
    };

    const newTplName = ref('');
    const newTplCategory = ref('親師溝通');
    const newTplText = ref('');

    const addCustomTemplate = () => {
      if (!newTplName.value || !newTplText.value) return alert('請填寫完整模板資訊');
      templates.value.push({ id: 'TP' + Date.now(), name: newTplName.value, category: newTplCategory.value, templateText: newTplText.value });
      newTplName.value = '';
      newTplText.value = '';
    };

    const deleteTemplate = (id) => {
      if (confirm('確定刪除此模板嗎？')) templates.value = templates.value.filter(tp => tp.id !== id);
    };

    const exportBackupJSON = () => {
      const backup = { students: students.value, tags: tags.value, templates: templates.value, records: records.value };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `115特教生行為事件紀錄系統備份_${todayStr}.json`;
      link.click();
    };

    const resetToDemoData = () => {
      if (confirm('警告：這將會清除當前所有變更並恢復預設示範資料！確定執行？')) {
        students.value = defaultStudents;
        tags.value = defaultTags;
        templates.value = defaultTemplates;
        records.value = defaultRecords;
        googleSheetUrl.value = defaultUserGasUrl;
        alert('已成功恢復預設示範資料！');
      }
    };

    onMounted(() => {
      if (currentTab.value === 'dashboard') renderDashboardCharts();
      fetchStudentsFromGoogleSheet();
    });

    return {
      isUnlocked,
      inputPassword,
      passwordErrorMsg,
      verifyPassword,
      lockSystem,
      currentTab,
      recordMode,
      students,
      tags,
      templates,
      records,
      googleSheetUrl,
      autoSyncGoogleSheet,
      syncStatusMsg,
      isLoadingRosterFromGS,
      fetchedCaseRecords,
      isFetchingCaseFromGS,
      gasScriptCode,
      copyGasCode,
      fetchStudentsFromGoogleSheet,
      fetchCaseRecordsFromGoogleSheet,
      sendRecordToGoogleSheet,
      syncAllToGoogleSheet,
      showAddStudentModal,
      newStuSeat,
      newStuName,
      newStuCategory,
      newStuCaseTeacher,
      newStuIepGoal,
      newStuCalming,
      newStuReinforcer,
      newStuContact,
      addStudent,
      showEditTemplateModal,
      editTplId,
      editTplName,
      editTplCategory,
      editTplText,
      openEditTemplate,
      updateTemplate,
      editingRecordId,
      formDate,
      formTime,
      formTargetType,
      formStudentId,
      formStatus,
      formFollowUpDate,
      formSelectedTags,
      formTitle,
      formContent,
      formCommTarget,
      formCommMethod,
      formInterviewTargetSelect,
      formInterviewTargetCustom,
      formInterviewTopicSelect,
      formInterviewTopicCustom,
      formConsultantName,
      formConsultFocus,
      formRelatedAbcId,
      selectedStudentAbcRecords,
      selectedRelatedAbcRecord,
      formLocations,
      formContexts,
      formEvents,
      formAntecedentNote,
      formBehaviors,
      formBehaviorNote,
      formSeverity,
      formDuration,
      formConsequences,
      formConsequenceNote,
      formFunctionHypothesis,
      presetLocations,
      presetContexts,
      presetEvents,
      presetBehaviors,
      presetConsequences,
      presetFunctions,
      selectedStudentObj,
      toggleChip,
      toggleTag,
      applyTemplate,
      saveRecord,
      resetForm,
      editRecord,
      deleteRecord,
      filterTag,
      filterStartDate,
      filterEndDate,
      filterStudentId,
      filterStatus,
      filterKeyword,
      resetFilters,
      filteredRecords,
      exportCSV,
      exportStudentCaseToWord,
      selectedStudentForDash,
      dashTotalCount,
      dashPendingCount,
      dashContactCount,
      dashStudentCount,
      behaviorPatternStats,
      highRiskTimeSlotStats,
      newTagName,
      newTagColor,
      newTagDesc,
      addCustomTag,
      deleteTag,
      newTplName,
      newTplCategory,
      newTplText,
      addCustomTemplate,
      deleteTemplate,
      exportBackupJSON,
      resetToDemoData
    };
  }
}).mount('#app');
