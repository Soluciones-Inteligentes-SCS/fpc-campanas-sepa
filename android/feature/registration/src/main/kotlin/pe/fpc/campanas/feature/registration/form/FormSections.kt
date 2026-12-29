package pe.fpc.campanas.feature.registration.form

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.InputTransformation
import androidx.compose.foundation.text.input.maxLength
import androidx.compose.foundation.text.input.OutputTransformation
import androidx.compose.foundation.text.input.TextFieldBuffer
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.insert
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.collections.immutable.persistentListOf
import kotlinx.collections.immutable.toImmutableList
import pe.fpc.campanas.core.designsystem.component.CampanasCard
import pe.fpc.campanas.core.designsystem.component.CampanasTextField
import pe.fpc.campanas.core.designsystem.component.ChoiceButtons
import pe.fpc.campanas.core.designsystem.component.ExamRow
import pe.fpc.campanas.core.designsystem.component.FieldError
import pe.fpc.campanas.core.designsystem.component.FieldLabel
import pe.fpc.campanas.core.designsystem.component.Hint
import pe.fpc.campanas.core.designsystem.component.InlineAlert
import pe.fpc.campanas.core.designsystem.component.LinkButton
import pe.fpc.campanas.core.designsystem.component.OptionButton
import pe.fpc.campanas.core.designsystem.component.OptionTone
import pe.fpc.campanas.core.designsystem.component.RecordButton
import pe.fpc.campanas.core.designsystem.component.SignaturePad
import pe.fpc.campanas.core.designsystem.component.SignaturePadState
import pe.fpc.campanas.core.designsystem.component.SingleChoiceChips
import pe.fpc.campanas.core.designsystem.component.SmallButton
import pe.fpc.campanas.core.designsystem.theme.CampanasTheme
import pe.fpc.campanas.core.designsystem.theme.CancerTypeColors
import pe.fpc.campanas.core.designsystem.theme.Tone
import pe.fpc.campanas.core.model.DocumentType
import pe.fpc.campanas.core.model.Form
import pe.fpc.campanas.core.model.Insurance
import pe.fpc.campanas.core.model.ScreeningResult
import pe.fpc.campanas.core.model.Sex
import pe.fpc.campanas.core.model.isFinding
import pe.fpc.campanas.feature.registration.R
import pe.fpc.campanas.feature.registration.ui.DecimalInput
import pe.fpc.campanas.feature.registration.ui.DigitsInput

/*
 * Controles de cada sección de la ficha. Los usan el registro (un paso por sección) y la
 * corrección por sección, para que se vean y se comporten igual.
 */

/** «987654321» se ve «987 654 321» al escribir; se guarda sin espacios. */
internal object PhoneGrouping : OutputTransformation {
    override fun TextFieldBuffer.transformOutput() {
        if (length > 6) insert(6, " ")
        if (length > 3) insert(3, " ")
    }
}

@Composable
internal fun documentTypeLabel(type: DocumentType): String = when (type) {
    DocumentType.DNI -> "DNI"
    DocumentType.CE -> stringResource(R.string.reg_doc_ce)
    DocumentType.CPP -> "CPP"
}

@Composable
internal fun resultLabel(result: ScreeningResult?): String = stringResource(
    when (result) {
        null -> R.string.reg_result_pending
        ScreeningResult.NEGATIVE -> R.string.reg_result_negative
        ScreeningResult.SUSPECTED -> R.string.reg_result_suspected
        ScreeningResult.POSITIVE -> R.string.reg_result_positive
    },
)

@Composable
internal fun insuranceLabel(insurance: Insurance): String = when (insurance) {
    Insurance.SIS -> "SIS"
    Insurance.ESSALUD -> "EsSalud"
    Insurance.OTHER -> stringResource(R.string.reg_insurance_other)
}

/** M-50: tipo y número de documento. */
@Composable
internal fun DocumentSection(
    form: RecordForm,
    choices: FormChoices,
    error: Boolean,
    onAction: (FormAction) -> Unit,
    modifier: Modifier = Modifier,
    onDone: (() -> Unit)? = null,
) {
    val type = choices.documentType
    val digits = remember(type) { DigitsInput(type.length) }
    Column(modifier = modifier, verticalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.field)) {
        Column {
            FieldLabel(stringResource(R.string.reg_doc_type), modifier = Modifier.padding(bottom = 6.dp))
            ChoiceButtons(
                options = DocumentTypes,
                selected = type,
                onSelect = { onAction(FormAction.SetDocumentType(it)) },
                label = { documentTypeLabel(it) },
            )
        }
        CampanasTextField(
            state = form.fields.document,
            label = stringResource(R.string.reg_doc_number),
            optional = true,
            helper = stringResource(R.string.reg_doc_length, type.length),
            error = if (error) stringResource(R.string.reg_doc_error, type.length) else null,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword, imeAction = ImeAction.Done),
            onKeyboardAction = { onDone?.invoke() },
            inputTransformation = digits,
        )
    }
}

private val DocumentTypes = DocumentType.entries.toImmutableList()
private val Sexes = persistentListOf(Sex.FEMALE, Sex.MALE)
private val Insurances = Insurance.entries.toImmutableList()

/** M-51 (parte 1): quién es. */
@Composable
internal fun IdentitySection(
    form: RecordForm,
    choices: FormChoices,
    formType: Form,
    nameError: Boolean,
    ageError: Boolean,
    onAction: (FormAction) -> Unit,
    modifier: Modifier = Modifier,
) {
    val spacing = CampanasTheme.spacing
    Column(modifier = modifier, verticalArrangement = Arrangement.spacedBy(spacing.field)) {
        CampanasTextField(
            state = form.fields.fullName,
            label = stringResource(if (formType == Form.CHILD) R.string.reg_name_child else R.string.reg_name),
            placeholder = stringResource(R.string.reg_name_placeholder),
            error = if (nameError) stringResource(R.string.reg_name_error) else null,
            keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Words, imeAction = ImeAction.Next),
        )
        Row(horizontalArrangement = Arrangement.spacedBy(spacing.sm), verticalAlignment = Alignment.Top) {
            Column(Modifier.weight(2f)) {
                FieldLabel(stringResource(R.string.reg_sex), modifier = Modifier.padding(bottom = 6.dp))
                ChoiceButtons(
                    options = Sexes,
                    selected = choices.sex,
                    onSelect = { onAction(FormAction.SetSex(it)) },
                    label = { stringResource(if (it == Sex.FEMALE) R.string.reg_sex_female else R.string.reg_sex_male) },
                )
            }
            CampanasTextField(
                state = form.fields.age,
                label = stringResource(R.string.reg_age),
                error = if (ageError) stringResource(R.string.reg_age_error) else null,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword, imeAction = ImeAction.Next),
                inputTransformation = remember { DigitsInput(3) },
                modifier = Modifier.weight(1f),
            )
        }
        if (formType != Form.AWARENESS) {
            Column {
                FieldLabel(stringResource(R.string.reg_insurance), modifier = Modifier.padding(bottom = 6.dp))
                ChoiceButtons(
                    options = Insurances,
                    selected = choices.insurance,
                    onSelect = { onAction(FormAction.SetInsurance(it)) },
                    label = { insuranceLabel(it) },
                )
            }
        }
        if (formType == Form.CHILD) {
            if (choices.showBody) {
                Row(horizontalArrangement = Arrangement.spacedBy(spacing.sm)) {
                    CampanasTextField(
                        state = form.fields.weight,
                        label = stringResource(R.string.reg_weight),
                        optional = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                        inputTransformation = DecimalInput,
                        modifier = Modifier.weight(1f),
                    )
                    CampanasTextField(
                        state = form.fields.height,
                        label = stringResource(R.string.reg_height),
                        optional = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                        inputTransformation = remember { DigitsInput(3) },
                        modifier = Modifier.weight(1f),
                    )
                }
            } else {
                LinkButton(text = stringResource(R.string.reg_add_body), onClick = { onAction(FormAction.ToggleBody) })
            }
        }
    }
}

/** M-51 (parte 2): cómo ubicarla. En un menor, el celular es el del acompañante. */
@Composable
internal fun ContactSection(
    form: RecordForm,
    choices: FormChoices,
    minor: Boolean,
    phoneError: Boolean,
    extraPhoneError: Boolean,
    onAction: (FormAction) -> Unit,
    modifier: Modifier = Modifier,
) {
    val spacing = CampanasTheme.spacing
    Column(modifier = modifier, verticalArrangement = Arrangement.spacedBy(spacing.field)) {
        CampanasTextField(
            state = form.fields.phone,
            label = stringResource(if (minor) R.string.reg_phone_companion else R.string.reg_phone),
            placeholder = "987 654 321",
            helper = stringResource(R.string.reg_phone_helper),
            error = if (phoneError) stringResource(R.string.reg_phone_error) else null,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone, imeAction = ImeAction.Next),
            inputTransformation = remember { DigitsInput(9) },
            outputTransformation = PhoneGrouping,
        )
        if (choices.showExtraContact) {
            CampanasTextField(
                state = form.fields.extraContactName,
                label = stringResource(R.string.reg_extra_name),
                optional = true,
                keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Words, imeAction = ImeAction.Next),
            )
            Column {
                FieldLabel(stringResource(R.string.reg_extra_relation), modifier = Modifier.padding(bottom = 6.dp))
                SingleChoiceChips(
                    options = ContactRelations,
                    selected = choices.contactRelation,
                    onSelect = { onAction(FormAction.SetContactRelation(it)) },
                    optionLabel = { it },
                )
            }
            CampanasTextField(
                state = form.fields.extraPhone,
                label = stringResource(R.string.reg_extra_phone),
                optional = true,
                error = if (extraPhoneError) stringResource(R.string.reg_phone_error) else null,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                inputTransformation = remember { DigitsInput(9) },
                outputTransformation = PhoneGrouping,
            )
        } else {
            LinkButton(
                text = stringResource(
                    if (form.fields.phone.text.isEmpty()) R.string.reg_add_extra_suggested else R.string.reg_add_extra,
                ),
                onClick = { onAction(FormAction.ToggleExtraContact) },
            )
        }
    }
}

/**
 * Acompañante de la persona. En un menor es obligatorio: firma y responde por él o ella. Un
 * adulto también puede venir acompañado (opcional): queda registrado, pero firma él mismo.
 */
@Composable
internal fun CompanionSection(
    form: RecordForm,
    choices: FormChoices,
    nameError: Boolean,
    onAction: (FormAction) -> Unit,
    modifier: Modifier = Modifier,
    minor: Boolean = true,
) {
    Column(modifier = modifier, verticalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.field)) {
        if (!minor) Hint(stringResource(R.string.reg_companion_adult_hint))
        CampanasTextField(
            state = form.fields.guardianName,
            label = stringResource(R.string.reg_companion_name),
            optional = !minor,
            error = if (nameError) stringResource(R.string.reg_companion_error) else null,
            keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Words, imeAction = ImeAction.Next),
        )
        Column {
            FieldLabel(stringResource(R.string.reg_companion_relationship), modifier = Modifier.padding(bottom = 6.dp))
            SingleChoiceChips(
                options = if (minor) Relationships else AdultRelationships,
                selected = choices.relationship,
                onSelect = { onAction(FormAction.SetRelationship(it)) },
                optionLabel = { it },
            )
        }
    }
}

/**
 * M-52: el texto en palabras simples (para leer en voz alta), el legal plegado y la firma.
 * Las acciones (Acepto y firmo / No acepta) las pone quien lo usa.
 */
@Composable
internal fun ConsentSection(
    text: ConsentTextUi?,
    handoverTo: String,
    signerName: String,
    pad: SignaturePadState,
    signatureError: Boolean,
    showLegal: Boolean,
    onToggleLegal: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val c = CampanasTheme.colors
    val spacing = CampanasTheme.spacing
    Column(modifier = modifier, verticalArrangement = Arrangement.spacedBy(spacing.lg)) {
        InlineAlert(text = stringResource(R.string.reg_consent_handover, handoverTo), tone = Tone.Blue)
        if (text == null) {
            InlineAlert(text = stringResource(R.string.reg_consent_no_template), tone = Tone.Amber)
            return@Column
        }
        Text(text = stringResource(R.string.reg_consent_plain_title), style = CampanasTheme.typography.label, color = c.textSecondary)
        Text(
            text = text.plain,
            style = CampanasTheme.typography.bodyLarge.copy(fontSize = 18.sp, lineHeight = 28.sp),
            color = c.heading,
        )
        LinkButton(
            text = stringResource(if (showLegal) R.string.reg_consent_hide_legal else R.string.reg_consent_show_legal),
            onClick = onToggleLegal,
        )
        if (showLegal) {
            CampanasCard {
                Text(text = text.legal, style = CampanasTheme.typography.bodyMedium, color = c.text)
            }
        }
        Column {
            FieldLabel(stringResource(R.string.reg_consent_sign_label), modifier = Modifier.padding(bottom = 6.dp))
            SignaturePad(state = pad, signerName = signerName, error = signatureError)
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth().padding(top = 4.dp)) {
                Text(
                    text = stringResource(R.string.reg_consent_version, text.version),
                    style = CampanasTheme.typography.bodySmall,
                    color = c.textSecondary,
                    modifier = Modifier.weight(1f),
                )
                LinkButton(text = stringResource(R.string.reg_consent_clear), onClick = { pad.clear() })
            }
            if (signatureError) FieldError(stringResource(R.string.reg_consent_sign_error))
        }
    }
}

private val ResultOptions = persistentListOf(null, ScreeningResult.NEGATIVE, ScreeningResult.SUSPECTED, ScreeningResult.POSITIVE)

/** M-53: pruebas de la actividad y, si la actividad lo admite, su resultado en la misma fila. */
@Composable
internal fun ExamsSection(
    context: FormContext,
    choices: FormChoices,
    onAction: (FormAction) -> Unit,
    modifier: Modifier = Modifier,
) {
    Column(modifier = modifier, verticalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.md)) {
        context.exams.forEachIndexed { index, exam ->
            val checked = exam.id in choices.exams
            val result = choices.results[exam.id]
            ExamRow(
                name = exam.name,
                typeName = exam.typeName,
                typeColor = exam.typeColorArgb?.let { Color(it) } ?: CancerTypeColors.fallbackFor(index),
                checked = checked,
                onToggle = { onAction(FormAction.ToggleExam(exam.id)) },
                note = if (result?.isFinding == true) stringResource(R.string.reg_exam_finding) else null,
                result = if (context.acceptsResults) {
                    {
                        ChoiceButtons(
                            options = ResultOptions,
                            selected = result,
                            onSelect = { onAction(FormAction.SetResult(exam.id, it)) },
                            label = { resultLabel(it) },
                            tone = {
                                when (it) {
                                    ScreeningResult.NEGATIVE -> OptionTone.Success
                                    ScreeningResult.SUSPECTED -> OptionTone.Warning
                                    ScreeningResult.POSITIVE -> OptionTone.Danger
                                    null -> OptionTone.Default
                                }
                            },
                            height = 44.dp,
                        )
                    }
                } else {
                    null
                },
            )
        }
        if (!context.acceptsResults && context.hasExams) {
            Hint(stringResource(R.string.reg_exam_results_hq))
        }
        context.freeTextExams?.let { Hint(stringResource(R.string.reg_exam_free_text, it)) }
    }
}

/** M-54: una pregunta, opciones grandes a todo el ancho. */
@Composable
internal fun QuestionSection(
    question: QuestionUi,
    selected: List<String>,
    onAnswer: (String) -> Unit,
    modifier: Modifier = Modifier,
    compact: Boolean = false,
) {
    val c = CampanasTheme.colors
    Column(modifier = modifier, verticalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.sm)) {
        Text(
            text = question.text,
            style = if (compact) {
                CampanasTheme.typography.value
            } else {
                CampanasTheme.typography.titleSmall.copy(fontSize = 20.sp, lineHeight = 28.sp, fontWeight = FontWeight.SemiBold)
            },
            color = c.heading,
        )
        Text(
            text = stringResource(if (question.multiple) R.string.reg_q_multiple else R.string.reg_q_single),
            style = CampanasTheme.typography.bodySmall,
            color = c.textSecondary,
            modifier = Modifier.padding(bottom = 4.dp),
        )
        question.options.forEach { option ->
            OptionButton(
                text = option.text,
                // Las fichas anteriores al generador guardaban el texto.
                selected = option.id in selected || option.text in selected,
                onClick = { onAnswer(option.id) },
                multiple = question.multiple,
            )
        }
    }
}

/** Observación opcional: texto o nota de voz, y la transcripción si ya llegó. */
@Composable
internal fun ObservationSection(
    form: RecordForm,
    choices: FormChoices,
    audio: AudioUi,
    onRecord: () -> Unit,
    onPlay: () -> Unit,
    onDeleteAudio: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val c = CampanasTheme.colors
    Column(modifier = modifier, verticalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.field)) {
        CampanasTextField(
            state = form.fields.observation,
            label = stringResource(R.string.reg_obs_text),
            optional = true,
            keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
            lineLimits = TextFieldLineLimits.MultiLine(minHeightInLines = 3, maxHeightInLines = 6),
        )
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.lg)) {
            RecordButton(recording = audio.recording, onClick = onRecord)
            Column(Modifier.weight(1f)) {
                Text(
                    text = stringResource(
                        when {
                            audio.recording -> R.string.reg_obs_recording
                            choices.audio != null -> R.string.reg_obs_audio_saved
                            else -> R.string.reg_obs_audio_hint
                        },
                        (choices.audio?.durationMs ?: 0) / 1000,
                    ),
                    style = CampanasTheme.typography.bodySmall,
                    color = c.textSecondary,
                )
                if (audio.failed) {
                    Text(text = stringResource(R.string.reg_obs_audio_failed), style = CampanasTheme.typography.bodySmall, color = c.danger)
                }
            }
        }
        if (choices.audio != null && !audio.recording) {
            Row(horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.sm)) {
                SmallButton(
                    text = stringResource(if (audio.playing) R.string.reg_obs_stop else R.string.reg_obs_play),
                    onClick = onPlay,
                )
                SmallButton(text = stringResource(R.string.reg_obs_delete), onClick = onDeleteAudio)
            }
        }
        if (form.fields.transcription.text.isNotEmpty()) {
            CampanasTextField(
                state = form.fields.transcription,
                label = stringResource(R.string.reg_obs_transcription),
                optional = true,
                lineLimits = TextFieldLineLimits.MultiLine(minHeightInLines = 2, maxHeightInLines = 6),
            )
        }
    }
}

/** Puntaje del test grupal impreso: se copia de la ficha en papel, pre y post. */
@Composable
internal fun GroupTestSection(
    form: RecordForm,
    max: Int,
    preError: Boolean,
    postError: Boolean,
    modifier: Modifier = Modifier,
) {
    Column(modifier = modifier, verticalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.field)) {
        Hint(stringResource(R.string.reg_group_hint, max))
        Row(horizontalArrangement = Arrangement.spacedBy(CampanasTheme.spacing.lg)) {
            CampanasTextField(
                state = form.fields.groupPre,
                label = stringResource(R.string.reg_group_pre),
                placeholder = stringResource(R.string.reg_group_placeholder, max),
                optional = true,
                error = if (preError) stringResource(R.string.reg_group_error, max) else null,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number, imeAction = ImeAction.Next),
                inputTransformation = InputTransformation.maxLength(2),
                modifier = Modifier.weight(1f),
            )
            CampanasTextField(
                state = form.fields.groupPost,
                label = stringResource(R.string.reg_group_post),
                placeholder = stringResource(R.string.reg_group_placeholder, max),
                optional = true,
                error = if (postError) stringResource(R.string.reg_group_error, max) else null,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number, imeAction = ImeAction.Done),
                inputTransformation = InputTransformation.maxLength(2),
                modifier = Modifier.weight(1f),
            )
        }
    }
}
