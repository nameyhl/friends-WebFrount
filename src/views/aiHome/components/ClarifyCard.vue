<script setup>
import { computed, reactive, ref, watch } from 'vue'

/**
 * 追问卡片（M6）
 * 直接嵌在当前这条助手回答里，用户填完/选完后由父组件继续同一个流，不新增对话消息。
 */
const props = defineProps({
  clarify: {
    type: Object,
    required: true,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['submit', 'skip'])

const fields = computed(() => props.clarify.fields || [])
const status = computed(() => props.clarify.status || 'pending')
const answered = computed(() => status.value === 'answered')
const skipped = computed(() => status.value === 'skipped')
const expired = computed(() => status.value === 'expired')

const draft = reactive({})
const errorText = ref('')
const submitting = ref(false)

const initDraft = () => {
  Object.keys(draft).forEach((key) => delete draft[key])
  for (const field of fields.value) {
    if (field.type === 'multi_select') draft[field.key] = []
    else draft[field.key] = ''
  }
}

watch(
  () => props.clarify.clarifyId,
  () => {
    initDraft()
    if (props.clarify.draft) Object.assign(draft, props.clarify.draft)
    errorText.value = ''
  },
  { immediate: true },
)

const isBlank = (value) =>
  value === undefined ||
  value === null ||
  (typeof value === 'string' && value.trim() === '') ||
  (Array.isArray(value) && value.length === 0)

const statusText = computed(() => {
  if (answered.value) return '已回答'
  if (skipped.value) return '已跳过'
  if (expired.value) return '已失效'
  return '等你补充 · 30 分钟内有效'
})

// 已回答后折叠成一行摘要，便于回看
const answerSummary = computed(() => {
  if (!answered.value) return ''
  const parts = []
  for (const field of fields.value) {
    const value = (props.clarify.answers || {})[field.key]
    if (isBlank(value)) continue
    const texts = (Array.isArray(value) ? value : [value]).map((item) => {
      const option = (field.options || []).find((opt) => opt.value === item)
      return option ? option.label : item
    })
    parts.push(`${field.label}：${texts.join('、')}`)
  }
  return parts.join(' · ') || '已提交'
})

const optionLabel = (field, value) => {
  const option = (field.options || []).find((opt) => opt.value === value)
  return option ? option.label : value
}

const validate = () => {
  for (const field of fields.value) {
    const value = draft[field.key]
    if (isBlank(value)) {
      if (field.required) return `请填写「${field.label}」`
      continue
    }
    if (field.type === 'select' || field.type === 'member_select') {
      if (!(field.options || []).some((opt) => opt.value === value)) {
        return `「${field.label}」的选项无效，请重新选择`
      }
    }
    if (field.type === 'multi_select') {
      const values = Array.isArray(value) ? value : [value]
      if ((field.options || []).length) {
        const invalid = values.find(
          (item) => !(field.options || []).some((opt) => opt.value === item),
        )
        if (invalid) return `「${field.label}」的选项无效，请重新选择`
      }
    }
  }
  return ''
}

const submit = () => {
  if (submitting.value || status.value !== 'pending') return
  const message = validate()
  if (message) {
    errorText.value = message
    return
  }
  errorText.value = ''
  submitting.value = true
  emit('submit', { clarifyId: props.clarify.clarifyId, answers: { ...draft } })
}

const skip = () => {
  if (submitting.value || status.value !== 'pending') return
  errorText.value = ''
  submitting.value = true
  emit('skip', { clarifyId: props.clarify.clarifyId })
}

// 父组件处理完（成功或失败）后解除按钮 loading
const release = () => {
  submitting.value = false
}
defineExpose({ release })
</script>

<template>
  <div class="clarifyCard" :class="status">
    <div class="clarifyHead">
      <span class="clarifyIcon">❓</span>
      <span class="clarifyLabel">需要你确认</span>
      <span class="clarifyStatus">{{ statusText }}</span>
    </div>

    <div class="clarifyBody">
      <p class="question">{{ clarify.question }}</p>

      <template v-if="status === 'pending'">
        <div v-for="field in fields" :key="field.key" class="fieldRow">
          <div class="fieldLabel">
            {{ field.label }}
            <span v-if="field.required" class="required">*</span>
          </div>

          <!-- 成员选择：卡片式，展示区分线索（同名者唯一可依赖的信息） -->
          <div v-if="field.type === 'member_select'" class="memberList">
            <div
              v-for="option in field.options || []"
              :key="option.value"
              class="memberItem"
              :class="{ active: draft[field.key] === option.value }"
              @click="draft[field.key] = option.value"
            >
              <span class="radio" :class="{ checked: draft[field.key] === option.value }"></span>
              <div class="memberMain">
                <div class="memberName">{{ option.label }}</div>
                <div v-if="option.hint" class="memberHint">{{ option.hint }}</div>
              </div>
            </div>
            <div v-if="!(field.options || []).length" class="emptyHint">暂无候选成员</div>
          </div>

          <el-select
            v-else-if="field.type === 'select'"
            v-model="draft[field.key]"
            class="fieldControl"
            :placeholder="field.placeholder || '请选择'"
            clearable
          >
            <el-option
              v-for="option in field.options || []"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>

          <el-select
            v-else-if="field.type === 'multi_select'"
            v-model="draft[field.key]"
            class="fieldControl"
            multiple
            :placeholder="field.placeholder || '可多选'"
            clearable
          >
            <el-option
              v-for="option in field.options || []"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>

          <el-date-picker
            v-else-if="field.type === 'datetime'"
            v-model="draft[field.key]"
            class="fieldControl"
            type="datetime"
            value-format="YYYY-MM-DD HH:mm"
            format="YYYY-MM-DD HH:mm"
            :placeholder="field.placeholder || '选择日期时间'"
          />

          <el-input-number
            v-else-if="field.type === 'number'"
            v-model="draft[field.key]"
            class="fieldControl"
            :controls="false"
            :placeholder="field.placeholder || '请输入数字'"
          />

          <el-input
            v-else
            v-model="draft[field.key]"
            class="fieldControl"
            :placeholder="field.placeholder || '请输入'"
          />
        </div>

        <div v-if="errorText" class="clarifyError">{{ errorText }}</div>

        <div class="clarifyFoot">
          <el-button size="small" :disabled="submitting" @click="skip">跳过</el-button>
          <el-button size="small" type="primary" :loading="submitting" @click="submit">
            提交并继续
          </el-button>
        </div>
      </template>

      <div v-else-if="answered" class="summary">{{ answerSummary }}</div>
      <div v-else-if="skipped" class="summary">已跳过，助手会按现有信息继续</div>
      <div v-else-if="expired" class="summary expiredText">该问题已失效，请重新发起</div>
    </div>
  </div>
</template>

<style scoped>
.clarifyCard {
  margin-top: 10px;
  max-width: 460px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: linear-gradient(180deg, #fffdf8, #fff);
  box-shadow: 0 4px 14px rgba(43, 38, 34, 0.06);
  overflow: hidden;
}

.clarifyHead {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-bottom: 1px dashed var(--line);
  background-color: var(--paper);
}

.clarifyIcon {
  font-size: 15px;
}

.clarifyLabel {
  font-family: var(--display);
  font-size: 14px;
  font-weight: 700;
  color: var(--ink);
}

.clarifyStatus {
  margin-left: auto;
  font-size: 11px;
  color: var(--gold);
}

.clarifyBody {
  padding: 12px 14px 8px;
}

.question {
  margin: 0 0 12px;
  font-size: 13px;
  line-height: 1.7;
  color: var(--ink);
}

.fieldRow {
  margin-bottom: 10px;
}

.fieldLabel {
  margin-bottom: 5px;
  font-size: 12px;
  color: var(--ink-3);
}

.required {
  color: #c2533f;
}

.fieldControl {
  width: 100%;
}

.memberList {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.memberItem {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 9px 11px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background-color: #fff;
  cursor: pointer;
  transition: 0.18s;
}

.memberItem:hover {
  border-color: var(--accent);
}

.memberItem.active {
  border-color: var(--accent);
  background-color: var(--accent-soft);
}

.radio {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  margin-top: 2px;
  border: 1px solid var(--line);
  border-radius: 50%;
  background-color: #fff;
}

.radio.checked {
  border-color: var(--accent);
  background: radial-gradient(circle, var(--accent) 0 42%, #fff 46% 100%);
}

.memberMain {
  min-width: 0;
}

.memberName {
  font-size: 13px;
  color: var(--ink);
}

.memberHint {
  margin-top: 2px;
  font-size: 11px;
  line-height: 1.5;
  color: var(--ink-3);
}

.emptyHint {
  font-size: 12px;
  color: var(--ink-3);
}

.clarifyError {
  padding: 2px 0 6px;
  font-size: 12px;
  color: #c2533f;
}

.clarifyFoot {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 6px 0 8px;
}

.summary {
  font-size: 12px;
  line-height: 1.7;
  color: var(--ink-2);
  word-break: break-word;
}

.expiredText {
  color: #c2533f;
}

.clarifyCard.answered .clarifyStatus {
  color: var(--sage);
}

.clarifyCard.skipped,
.clarifyCard.expired {
  opacity: 0.75;
}

.clarifyCard.skipped .clarifyStatus,
.clarifyCard.expired .clarifyStatus {
  color: var(--ink-3);
}
</style>
