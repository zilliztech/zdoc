import React, { useEffect, useState } from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import RestHeader from '../RestHeader/index.js';
import Admonition from '@theme/Admonition'
import CodeBlock from '@theme/CodeBlock'
import { textFilter, getBaseUrl, getRandomString, chooseParamExample, filterSchemaOptions, mergeAllOf, formatSchemaDefault, getExampleLabel, getResponseEntries, getDefaultResponseStatus, getLocalizedDescription, splitAfterEndpoint, isControlPlane, getTokenPlaceholder, isRenderableExample, isVisibleInChannel, includesLang } from './utils.js'
import { useRuntimeReleaseChannel } from '../../utils/releaseChannel.ts';
import { i18n } from './i18n.js'
import styles from'./index.module.css';
import { cond, set } from 'lodash';

const primitiveConstants = ["boolean", "integer", "number", "string"]

const capitalizeDisplayLabel = (value = '') => value.toString().replace(/(^|[\s([/-])([a-z])/g, (_match, prefix, char) => `${prefix}${char.toUpperCase()}`)

const BaseURL = ({ endpoint, lang, target, baseUrls, onBaseUrlChange }) => {
    const [selectedBaseUrl, setSelectedBaseUrl] = useState(0)
    const { siteConfig } = useDocusaurusContext()
    const planeConfig = siteConfig.customFields?.planeConfig

    // If no custom base URLs, fall back to auto-detection
    if (!baseUrls || baseUrls.length === 0) {
        const { server, children, prompt } = getBaseUrl(endpoint, lang, target, planeConfig)
        return (<>
            <section>
                <section className={styles.sectionHeader}>
                    <span>{i18n[lang]['title.connection.endpoint']}</span>
                </section>
                <div style={{margin: '1rem 0'}}>
                    <p>{i18n[lang]['base.url.format.prompt']}</p>
                    <p className={styles.codeText}>{server}</p>
                </div>
                { prompt && <Admonition type="info" icon="📘" title={i18n[lang]["admonition.title"]}>
                    <div dangerouslySetInnerHTML={{__html: prompt}} />
                </Admonition>}
            </section>
            <section className={styles.exampleContainer}>
                <CodeBlock className="language-shell" children={children} />
            </section>
        </>)
    }

    const current = baseUrls[selectedBaseUrl]
    const resolvedPrompt = current["x-i18n"]?.[lang]?.prompt ?? current.prompt
    const resolvedLabel = current["x-i18n"]?.[lang]?.label ?? current.label
    const resolvedUrl = current["x-i18n"]?.[lang]?.url ?? current.url
    const { prompt: defaultPrompt } = getBaseUrl(endpoint, lang, target, planeConfig)

    return (<>
        <section>
            <section className={styles.sectionHeader}>
                <span>{i18n[lang]['title.connection.endpoint']}</span>
            </section>

            {/* Tab toggle */}
            {baseUrls.length > 1 && (
                <div className={styles.tabs} style={{ marginTop: '1rem', marginBottom: '1rem' }}>
                    {baseUrls.map((item, index) => (
                        <React.Fragment key={index}>
                            <input
                                name="baseurl-toggle"
                                type="radio"
                                id={`baseurl-tab-${index}`}
                                checked={selectedBaseUrl === index}
                                value={index}
                                onChange={() => {
                                    setSelectedBaseUrl(index)
                                    if (onBaseUrlChange) {
                                        onBaseUrlChange(baseUrls[index])
                                    }
                                }}
                            />
                            <label className={styles.tabLabel} htmlFor={`baseurl-tab-${index}`} data-label={capitalizeDisplayLabel(item["x-i18n"]?.[lang]?.label ?? item.label)}>
                                {capitalizeDisplayLabel(item["x-i18n"]?.[lang]?.label ?? item.label)}
                            </label>
                        </React.Fragment>
                    ))}
                </div>
            )}

            <div style={{margin: '1rem 0'}}>
                <p>{i18n[lang]['base.url.format.prompt']}</p>
                <p className={styles.codeText}>{resolvedUrl}</p>
            </div>
            { (defaultPrompt || resolvedPrompt) && <Admonition type="info" icon="📘" title={i18n[lang]["admonition.title"]}>
                { resolvedPrompt && (
                    <ul>
                        <li dangerouslySetInnerHTML={{__html: resolvedPrompt}} />
                    </ul>
                )}
                { defaultPrompt && current?.key !== 'on-demand-compute' && <div dangerouslySetInnerHTML={{__html: defaultPrompt}} /> }
            </Admonition>}
        </section>
        <section className={styles.exampleContainer}>
            <CodeBlock className="language-shell" children={current.shell} />
        </section>
    </>)
}

const Admonitions = ({ admonitions, lang }) => {
    if (!admonitions || admonitions.length === 0) {
        return null
    }

    return (
        <>
            {admonitions.map((item, index) => {
                const title = item["x-i18n"]?.[lang]?.title ?? item.title
                const content = item["x-i18n"]?.[lang]?.content ?? item.content
                return (
                    <Admonition
                        key={index}
                        type={item.type || 'info'}
                        title={title || item.type || i18n[lang]['admonition.title']}
                    >
                        <div dangerouslySetInnerHTML={{ __html: content }} />
                    </Admonition>
                )
            })}
        </>
    )
}

const Param = ({ name, description, type, format, required, example, inProp, enums, lang, target, x_i18n, admonitions, availability }) => {

    enums = enums? enums : []
    const translatedDescription = x_i18n?.[lang]?.description ? x_i18n[lang].description : description

    return (
        <div className={styles.paramContainer}>
            <div className={styles.paramLabels}>
                <span className={styles.paramName}>{name}</span>
                <span className={styles.label}>{type + (format ? "\<" + format + "\>" : "")}</span>
                <span className={styles.label}>{inProp}</span>
                { required && <span className={styles.required}>{i18n[lang]['label.required']}</span> }
                { availability === 'PUBLIC_PREVIEW' && <span className={styles.availabilityBadge}>{i18n[lang]['label.public.preview']}</span> }
            </div>
            <div className={styles.description} dangerouslySetInnerHTML={{__html: translatedDescription ? textFilter(translatedDescription, target, lang) : `<i>${i18n[lang]["to.be.added.soon"]}</i>`}}></div>
            <div>
                { admonitions && admonitions.length > 0 && <Admonitions admonitions={admonitions} lang={lang} /> }
                { enums.length > 0 && <Enums enums={enums} lang={lang} target={target} /> }
                { (example === 0 || isRenderableExample(example)) && <div>
                    <span className={styles.paramExample}>{i18n[lang]['label.example.value']}</span>
                    <span className={styles.label}>{example}</span>
                </div> }
            </div>
        </div>
    )
}

const Properties = ({ name, description, properties, requiredFields, required, lang, target }) => {
    // Parameter-level next/current staging (§1.12): the runtime channel is
    // hydration-safe and fail-closed — SSR/prerender and any deployment with
    // an unknown channel resolve to CURRENT, so next-staged properties are
    // absent from prerendered HTML exactly like NEXT pages are.
    const runtimeChannel = useRuntimeReleaseChannel()
    return (
        <>
            { (name || description) && <div className={styles.paramContainer}>
                { name && <div className={styles.paramLabels}>
                    <span className={styles.paramName}>{name}</span>
                    <span className={styles.label}>object</span>
                    { required && <span className={styles.required}>{i18n[lang]['label.required']}</span> }
                </div> }
                { description && <div className={styles.description} dangerouslySetInnerHTML={{__html: description ? textFilter(description, target, lang) : `<i>${i18n[lang]["to.be.added.soon"]}</i>`}}></div> }
            </div> }
            <div style={{ margin: name ? '0 0 0 2rem' : '0' }}>
                { properties && Object.keys(properties).filter(key => {
                    if (Object.keys(properties[key]).includes('x-include-target')) {
                        if (!properties[key]['x-include-target'].includes(target)) return false
                    }
                    if (!includesLang(properties[key], lang)) return false

                    return isVisibleInChannel(properties[key], runtimeChannel)
                }).map((propName, index) => {
                    const prop = mergeAllOf(properties[propName])
                    const desc = prop["x-i18n"]?.[lang]?.description ? prop["x-i18n"][lang].description : prop.description
                    const requireds = requiredFields instanceof Array ? requiredFields : []
                    if (prop.type === 'object') {
                        return (
                            <Properties key={index} 
                                name={propName} 
                                description={textFilter(desc, target, lang)}
                                properties={prop.properties} 
                                requiredFields={prop.required} 
                                required={requireds.includes(propName)}
                                lang={lang}
                                target={target} />
                        )
                    } else if (prop.type === 'array') {
                        return (
                            <Items key={index} 
                                name={propName} 
                                description={textFilter(desc, target, lang)}
                                obj={prop} 
                                required={requireds.includes(propName)}
                                lang={lang}
                                target={target} />
                        )
                    } else if (prop?.anyOf) {
                        return (
                            <AnyOf key={index} 
                                name={propName} 
                                description={textFilter(desc, target, lang)}
                                arr={prop.anyOf} 
                                required={requireds.includes(propName)}
                                lang={lang}
                                target={target} />
                        )
                    } else if (prop?.oneOf) {
                        return (
                            <OneOf key={index} 
                                name={propName} 
                                description={textFilter(desc, target, lang)}
                                arr={prop.oneOf} 
                                required={requireds.includes(propName)}
                                lang={lang}
                                target={target} />
                        )
                    } else if (prop?.$ref) {
                        // A $ref left in place is a recursive component the
                        // generator deliberately stopped expanding (see
                        // specLoader.resolveRefs). Name the type instead of
                        // rendering an empty primitive.
                        return (
                            <RecursiveRef key={index}
                                name={propName}
                                refPath={prop.$ref}
                                description={textFilter(desc, target, lang)}
                                required={requireds.includes(propName)}
                                lang={lang} />
                        )
                    } else {
                        return (
                            <Primitive key={index} 
                                name={propName} 
                                obj={prop} 
                                required={requireds.includes(propName)}
                                lang={lang}
                                target={target} />
                        )
                    }
                }) } 
            </div>
       
        </>
    )
}

const RecursiveRef = ({ name, refPath, description, required, lang }) => {
    const typeName = refPath.startsWith('#/components/schemas/') ? refPath.slice('#/components/schemas/'.length) : refPath
    return (
        <div className={styles.paramContainer}>
            <div className={styles.paramLabels}>
                <span className={styles.paramName}>{name}</span>
                <span className={styles.label}>object ({typeName})</span>
                { required && <span className={styles.required}>{i18n[lang]['label.required']}</span> }
            </div>
            { description && <div className={styles.description} dangerouslySetInnerHTML={{__html: description}}></div> }
        </div>
    )
}

const Items = ({ name, description, obj, required, lang, target }) => {
    obj = obj?.items?.allOf ? { ...obj, items: mergeAllOf(obj.items) } : obj
    return (
        <>
            { (name || description) && <div className={styles.paramContainer}>
                { name &&<div className={styles.paramLabels}>
                    <span className={styles.paramName}>{name}</span>
                    <span className={styles.label}>array</span>
                    { required && <span className={styles.required}>{i18n[lang]['label.required']}</span> }
                </div> }
                { description && <div className={styles.description} dangerouslySetInnerHTML={{__html: description ? textFilter(description, target, lang) : `<i>${i18n[lang]["to.be.added.soon"]}</i>`}}></div> }
            </div> }
            <div style={{ margin: name ? '0 0 0 2rem' : '0' }}>
                { obj.items && Object.keys(obj.items).includes('anyOf') && <AnyOf name={`[]${name}`} description={obj.items["x-i18n"]?.[lang]?.description ? obj.items["x-i18n"][lang].description : obj.items.description}
                    arr={obj.items.anyOf} required={obj.items.required}
                    lang={lang}
                    target={target} /> }
                { obj.items && Object.keys(obj.items).includes('oneOf') && <OneOf name={`[]${name}`} description={obj.items["x-i18n"]?.[lang]?.description ? obj.items["x-i18n"][lang].description : obj.items.description}
                    arr={obj.items.oneOf} required={obj.items.required}
                    lang={lang}
                    target={target} /> }
                { obj.items?.type === 'object' && <Properties name={`[]${name}`}
                    description={obj.items["x-i18n"]?.[lang]?.description ? obj.items["x-i18n"][lang].description : obj.items.description}
                    properties={obj.items.properties}
                    requiredFields={obj.items.required}
                    required={required}
                    lang={lang}
                    target={target} /> }
                { obj.items?.type === 'array' && <Items name={`[]${name}`}
                    description={obj.items["x-i18n"]?.[lang]?.description ? obj.items["x-i18n"][lang].description : obj.items.description}
                    obj={obj.items.items}
                    required={obj.items.items.required}
                    lang={lang}
                    target={target}  />}
                { primitiveConstants.includes(obj.items?.type) && obj.items?.type && <Primitive name={`[]${name}`}
                    obj={obj.items} 
                    required={obj.items.required}
                    lang={lang}
                    target={target} />}
                { obj.items?.$ref && <RecursiveRef name={`[]${name}`}
                    refPath={obj.items.$ref}
                    description={textFilter(obj.items["x-i18n"]?.[lang]?.description ? obj.items["x-i18n"][lang].description : obj.items.description, target, lang)}
                    required={required}
                    lang={lang} />}
            </div>
        </>
    )
}

const Primitive = ({ name, obj, required, lang, target }) => {
    // OpenAPI carries the default on the `default` key; the old destructure
    // read a `defaultValue` key that never exists, so this row never rendered.
    const { type, format, minimum, maximum, default: defaultValue } = obj;
    const description = obj["x-i18n"]?.[lang]?.description ? obj["x-i18n"][lang].description : obj.description
    const example = obj["x-i18n"]?.[lang]?.example ? obj["x-i18n"][lang].example : obj.example
    const enums = obj.enum ? obj.enum : []
    const admonitions = obj['x-admonition']
    const availability = obj['x-zilliz-availability']

    return (
        <div className={styles.paramContainer}>
            <div className={styles.paramLabels}>
                <span className={styles.paramName}>{name}</span>
                <span className={styles.label}>{type + (format ? "\<" + format + "\>" : "")}</span>
                { required && <span className={styles.required}>{i18n[lang]['label.required']}</span> }
                { availability === 'PUBLIC_PREVIEW' && <span className={styles.availabilityBadge}>{i18n[lang]['label.public.preview']}</span> }
            </div>
            <div className={styles.description} dangerouslySetInnerHTML={{__html: description ? textFilter(description, target, lang) : `<i>${i18n[lang]["to.be.added.soon"]}</i>`}}></div>
            <div>
                { admonitions && admonitions.length > 0 && <Admonitions admonitions={admonitions} lang={lang} /> }
                { (minimum || maximum) && <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <span className={styles.paramExample}>{i18n[lang]['label.value.range']}</span>
                    { minimum &&<span className={styles.label}>{obj.exclusiveMinimum ? `\> ${minimum}` : `\≥ ${minimum}`}</span>}
                    { maximum &&<span className={styles.label}>{obj.exclusiveMaximum ? `\< ${maximum}` : `\≤ ${maximum}`}</span>}
                </div> }
                { enums.length > 0 && <Enums enums={enums} defaultValue={defaultValue} lang={lang} target={target} /> }
                { defaultValue !== undefined && <div>
                    <span className={styles.paramExample}>{i18n[lang]['label.default']}</span>
                    <span className={styles.label}>{formatSchemaDefault(defaultValue)}</span>
                </div> }
                { (example === 0 || isRenderableExample(example)) && <div>
                    <span className={styles.paramExample}>{i18n[lang]['label.example.value']}</span>
                    <span className={styles.label}>{example}</span>
                </div> }
            </div>
        </div>
    )
}

const Enums = ({ enums, defaultValue, lang, target }) => {
    const [ enumItem, setEnumItem ] = useState(defaultValue ? defaultValue : enums[0])

    const handleEnumChange = (e) => {
        setEnumItem(e.target.value)
    }

    return (
        <div className={styles.description} style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', alignItems: 'center' }}>
            <label htmlFor="enumSelect" className={styles.paramExample}>{i18n[lang]['label.possible.values']}</label>
            <div className={styles.enumSelectWrapper}>
                <select id="enumSelect" className={styles.enumSelect} value={enumItem} onChange={handleEnumChange}>
                    {enums.map((enumValue) => textFilter(enumValue, target, lang))
                        .filter(enumValue => enumValue !== '').map((enumValue, index) => {
                            enumValue = enumValue.replace(/<\/?p>/g, "").replace(/<\/?em>/g, "_")
                            return (
                                <option key={index} value={enumValue}>{enumValue}</option>
                            )
                        })}
                </select>
            </div>
        </div>
    )
}

const Tab = ({ name, id, content, lang, target, selected, setSelected, optionValue }) => {
    // Handle undefined content
    if (!content) {
        return null
    }
    content = mergeAllOf(content)
    
    const fallbackLabel = content.label ? content.label : `${i18n[lang]["tab.option"]} ${id}`
    const value = optionValue || fallbackLabel.toUpperCase()
    const label = content?.['x-tab-label'] ? content['x-tab-label'] : fallbackLabel
    const displayLabel = capitalizeDisplayLabel(label)
    
    // Handle x-i18n for content description
    const translatedDescription = content?.["x-i18n"]?.[lang]?.description ? content["x-i18n"][lang].description : content?.description

    return (
        <>
            <input 
                name={name} 
                type="radio"  
                id={`${name}-tab${id}`} 
                checked={selected === value}
                value={value}
                onChange={e => { setSelected(e.target.value) }} />
            <label
                className={styles.tabLabel}
                htmlFor={`${name}-tab${id}`}
                data-label={displayLabel}
                onMouseDown={e => e.preventDefault()}
                onClick={e => {
                    // Drive selection from the label click and cancel the native
                    // label→radio activation. The radio is visually hidden with
                    // `clip: rect(0,0,0,0)`, so letting it receive focus makes the
                    // browser scroll it into view — yanking the page to a blank spot
                    // on every tab switch. Keyboard users still get onChange below.
                    e.preventDefault();
                    setSelected(value);
                }}>
                {displayLabel}
            </label>
            <div className={styles.tabPanel}>
                { content?.type === 'object' && <Properties description={translatedDescription} properties={content.properties} requiredFields={content.required} lang={lang} target={target} /> }
                { content?.type === 'array' && <Items description={translatedDescription} obj={content.items} required={content.items.required} lang={lang} target={target} /> }
                { (content?.type === 'string' || content?.type === 'number' || content?.type === 'integer' || content?.type === 'boolean') && <Primitive obj={{...content, description: translatedDescription}} lang={lang} target={target} /> }
                { content?.type === 'code' && <CodeBlock className="language-json" children={JSON.stringify(content.value, null, 4)} /> }
                { content?.type === 'reqs' && <CodeBlock className="language-bash" children={content.value} /> }
            </div>
        </>
    )
}

// A combinator (anyOf/oneOf) whose option list filtered down to a single
// entry renders its content directly — a lone tab label like "Zilliz Cloud"
// carries no choice and only adds noise. The panel body is exactly Tab's.
// When the wrapper already drew a named header with its own description
// (schema | object above a parameter description), the option's own
// type-level description would duplicate it, so it can be suppressed.
const SingleOption = ({ content, lang, target, showDescription = true }) => {
    if (!content) {
        return null
    }
    content = mergeAllOf(content)

    const translatedDescription = content?.["x-i18n"]?.[lang]?.description ? content["x-i18n"][lang].description : content?.description
    const optionDescription = showDescription ? translatedDescription : undefined

    return (
        <div className={styles.singleOptionPanel}>
            { content?.type === 'object' && <Properties description={optionDescription} properties={content.properties} requiredFields={content.required} lang={lang} target={target} /> }
            { content?.type === 'array' && <Items description={optionDescription} obj={content.items} required={content.items.required} lang={lang} target={target} /> }
            { (content?.type === 'string' || content?.type === 'number' || content?.type === 'integer' || content?.type === 'boolean') && <Primitive obj={{...content, description: optionDescription}} lang={lang} target={target} /> }
            { content?.type === 'code' && <CodeBlock className="language-json" children={JSON.stringify(content.value, null, 4)} /> }
            { content?.type === 'reqs' && <CodeBlock className="language-bash" children={content.value} /> }
        </div>
    )
}

// With one valid option left there is no scenario to pick, so the parameter
// header names the resolved type ("schema | object") instead of the
// combinator keyword — matching how plain typed properties read. Multi-option
// combinators keep the keyword that labels the tab row.
const combinatorHeaderLabel = (validItems, keyword) => {
    if (validItems.length !== 1) {
        return keyword
    }

    return validItems[0].item?.type || 'object'
}

const AnyOf = ({ name, description, arr, required, lang, target, onValueChange, x_i18n }) => {
    const r = getRandomString(5)
    const translatedDescription = x_i18n?.[lang]?.description ? x_i18n[lang].description : description
    const validItems = filterSchemaOptions(arr, lang, target)

    // Map tab labels to option values for responses and requestBody
    const getOptionValue = (label, index) => {
        if (name === 'responses' || name === 'requestBody') {
            // For responses and requestBody, map labels to OPTION 1, OPTION 2, etc.
            return `OPTION ${index + 1}`
        }
        return (label ? label : `${i18n[lang]["tab.option"]} ${index + 1}`).toUpperCase()
    }

    const defaultValue = validItems.length > 0 ? getOptionValue(validItems[0].item.label, validItems[0].originalIndex) : ''
    const [ selected, setSelected ] = useState(defaultValue)

    useEffect(() => {
        if (defaultValue && selected !== defaultValue) {
            setSelected(defaultValue)
        }
        if (onValueChange && defaultValue) {
            onValueChange(defaultValue)
        }
    }, [defaultValue])

    if (validItems.length === 0) {
        return null
    }

    const setSelectedOption = (value) => {
        setSelected(value)
        if (onValueChange) {
            onValueChange(value)
        }
    }

    return (<>
        { (name && name !== 'responses' && name !== 'requestBody') && <div className={styles.paramContainer}>
            <div className={styles.paramLabels}>
                <span className={styles.paramName}>{name}</span>
                <span className={styles.label}>{combinatorHeaderLabel(validItems, 'anyOf')}</span>
                { required && <span className={styles.required}>{i18n[lang]['label.required']}</span> }
            </div>
            <div className={styles.description} dangerouslySetInnerHTML={{__html: translatedDescription ? textFilter(translatedDescription, target, lang) : `<i>${i18n[lang]["to.be.added.soon"]}</i>`}}></div>
        </div> }
        { validItems.length === 1
            ? <div style={{ margin: (name && name !== 'responses' && name !== 'requestBody') ? '0 0 0 2rem' : '0' }}>
                <SingleOption content={validItems[0].item} lang={lang} target={target} showDescription={!(name && name !== 'responses' && name !== 'requestBody')} />
            </div>
            : <div style={{ margin: (name && name !== 'responses' && name !== 'requestBody') ? '0 0 0 2rem' : '0' }}>
                <div className={styles.tabs} style={{ marginTop: '1rem' }}>
                    {validItems.map(({ item, originalIndex }) => {
                        const optionValue = getOptionValue(item.label, originalIndex)
                        return (
                            <Tab key={originalIndex}
                                name={`${name}-${r}`}
                                id={originalIndex+1}
                                content={item}
                                lang={lang}
                                target={target}
                                selected={selected}
                                setSelected={setSelectedOption}
                                optionValue={optionValue} />
                        )
                    })}
                </div>
            </div> }
    </>)
}

const OneOf = ({ name, description, arr, required, lang, target, onValueChange, x_i18n }) => {
    const r = getRandomString(5)
    const translatedDescription = x_i18n?.[lang]?.description ? x_i18n[lang].description : description
    const validItems = filterSchemaOptions(arr, lang, target)

    // Map tab labels to option values for responses and requestBody
    const getOptionValue = (label, index) => {
        if (name === 'responses' || name === 'requestBody') {
            // For responses and requestBody, map labels to OPTION 1, OPTION 2, etc.
            return `OPTION ${index + 1}`
        }
        return (label ? label : `${i18n[lang]["tab.option"]} ${index + 1}`).toUpperCase()
    }

    const defaultValue = validItems.length > 0 ? getOptionValue(validItems[0].item.label, validItems[0].originalIndex) : ''
    const [ selected, setSelected ] = useState(defaultValue)

    useEffect(() => {
        if (defaultValue && selected !== defaultValue) {
            setSelected(defaultValue)
        }
        if (onValueChange && defaultValue) {
            onValueChange(defaultValue)
        }
    }, [defaultValue])

    if (validItems.length === 0) {
        return null
    }

    const setSelectedOption = (value) => {
        setSelected(value)
        if (onValueChange) {
            onValueChange(value)
        }
    }

    return (<>
        { (name && name !== 'responses' && name !== 'requestBody') && <div className={styles.paramContainer}>
            <div className={styles.paramLabels}>
                <span className={styles.paramName}>{name}</span>
                <span className={styles.label}>{combinatorHeaderLabel(validItems, 'oneOf')}</span>
                { required && <span className={styles.required}>{i18n[lang]['label.required']}</span> }
            </div>
            <div className={styles.description} dangerouslySetInnerHTML={{__html: translatedDescription ? textFilter(translatedDescription, target, lang) : `<i>${i18n[lang]["to.be.added.soon"]}</i>`}}></div>
        </div> }
        { validItems.length === 1
            ? <div style={{ margin: (name && name !== 'responses' && name !== 'requestBody') ? '0 0 0 2rem' : '0' }}>
                <SingleOption content={validItems[0].item} lang={lang} target={target} showDescription={!(name && name !== 'responses' && name !== 'requestBody')} />
            </div>
            : <div style={{ margin: (name && name !== 'responses' && name !== 'requestBody') ? '0 0 0 2rem' : '0' }}>
                <div className={styles.tabs} style={{ marginTop: '1rem' }}>
                    {validItems.map(({ item, originalIndex }) => {
                        const optionValue = getOptionValue(item.label, originalIndex)
                        return (
                            <Tab key={originalIndex}
                                name={`${name}-${r}`}
                                id={originalIndex+1}
                                content={item}
                                lang={lang}
                                target={target}
                                selected={selected}
                                setSelected={setSelectedOption}
                                optionValue={optionValue} />
                        )
                    })}
                </div>
            </div> }
    </>)
}

const normalizeExampleLabel = (value = '') => value.toString().trim().toLowerCase()

const getSelectedResponseLabel = (schema, selectedResponse) => {
    const options = schema?.anyOf || schema?.oneOf || []
    const optionNumber = selectedResponse?.match(/^OPTION\s+(\d+)$/i)?.[1]
    const selectedIndex = optionNumber ? Number(optionNumber) - 1 : -1
    const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null

    return selectedOption?.['x-tab-label'] || selectedOption?.label || selectedResponse
}

const ExampleResponses = ({ examples, schema, lang, target, selectedResponse }) => {
    const r = getRandomString(5)
    const selectedResponseLabel = getSelectedResponseLabel(schema, selectedResponse)

    const baseValidKeys = Object.keys(examples).filter(key => {
        var condition = true

        if (Object.keys(examples[key]).includes('x-include-target')) {
            condition = condition && examples[key]["x-include-target"].includes(target)
        }

        if (Object.keys(examples[key]).includes('x-target-lang')) {
            condition = condition && examples[key]["x-target-lang"] === lang
        }

        if (Object.keys(examples[key]).includes('x-target-response')) {
            condition = condition && examples[key]["x-target-response"] === selectedResponse
        }

        return condition
    })
    const matchingLabelKeys = baseValidKeys.filter(key =>
        !Object.keys(examples[key]).includes('x-target-response') &&
        normalizeExampleLabel(getExampleLabel(examples[key], key)) === normalizeExampleLabel(selectedResponseLabel)
    )
    const validKeys = matchingLabelKeys.length > 0 ? matchingLabelKeys : baseValidKeys

    // Handle case where no valid keys are found
    const defaultValue = validKeys.length > 0 ? getExampleLabel(examples[validKeys[0]], validKeys[0]).toUpperCase() : ''
    const availableLabels = validKeys.map(key => getExampleLabel(examples[key], key).toUpperCase())
    const [ selected, setSelected ] = useState(defaultValue)

    // Only update selection if there are available labels and current selection is invalid
    if (availableLabels.length > 0 && !availableLabels.includes(selected)) {
        setSelected(availableLabels[0])
    }

    if (validKeys.length === 1) {
        const key = validKeys[0]
        const label = getExampleLabel(examples[key], key)
        return (
            <div className={styles.singleExample}>
                <CodeBlock title={label} className="language-json rest-spec-example-code" children={JSON.stringify(examples[key].value, null, 4)} />
            </div>
        )
    }

    return (
        <div className={styles.tabs} style={{ marginTop: '1rem' }}>
            {validKeys.map((key, index) => {
                return (
                    <Tab key={index} 
                        name={"resExamples" + '-' + r} 
                        id={parseInt(key)} 
                        content={{ type: 'code', label: getExampleLabel(examples[key], key), value: examples[key].value }}
                        lang={lang}
                        target={target}
                        selected={selected}
                        setSelected={setSelected} />
                )
            })}
        </div>
    )
}

const ExampleRequests = ({ endpoint, method, headersExample, pathExample, queryExample, requestBody, requestExamples, lang, target, selectedRequest, baseUrl, selectedBaseUrl }) => {
    const { siteConfig } = useDocusaurusContext()
    const planeConfig = siteConfig.customFields?.planeConfig
    const condition = isControlPlane(endpoint, target, planeConfig)
    const effectiveBaseUrl = baseUrl ? baseUrl : (condition ? "\${BASE_URL}" : "\${CLUSTER_ENDPOINT}")
    const token = getTokenPlaceholder(endpoint, target, planeConfig, selectedBaseUrl)
    // Request-Timeout is a data-plane connection header; the control plane
    // does not accept it, so control-plane examples only carry Authorization
    // and Content-Type (CD-70).
    const timeoutHeader = condition ? '' : ` \\\n--header "Request-Timeout: 5"`
    var req = `export TOKEN="${token}"${pathExample ? "\n"+pathExample : ''}\n\ncurl --request ${method.toUpperCase()} \\\n--url "${effectiveBaseUrl}${endpoint}`
    req = (queryExample ? `${req}?${queryExample}` : req) + `"`
    req = headersExample ? `${req} \\\n${headersExample + timeoutHeader + ` \\\n--header "Content-Type: application/json"`}` : req

    if (requestBody?.content['application/json']?.example) {
        req += ` \\\n-d '${JSON.stringify(requestBody.content['application/json'].example, null, 4)}'`
        return (
            <CodeBlock className="language-bash" children={req} />
        )
    }

    // Op-level request samples for body-less operations (GET): the multi-tab
    // branch below keys on requestBody examples, which a GET never has, so
    // without this channel an operation whose query parameters are optional
    // and mutually exclusive would render a single curl with no query string
    // and neither usage mode demonstrated.
    if (Array.isArray(requestExamples) && requestExamples.length > 0) {
        const validEntries = requestExamples.filter(entry => {
            if (!entry || typeof entry !== 'object') return false
            const langMatch = !entry['x-target-lang'] || entry['x-target-lang'] === lang
            const targetMatch = !entry['x-include-target'] || entry['x-include-target'].includes(target)
            return langMatch && targetMatch
        })
        const entryReq = (entry) => {
            const envLines = Object.entries(entry.exports || {}).map(([name, value]) => `export ${name}="${value}"`).join('\n')
            let entryCurl = `export TOKEN="${token}"${envLines ? '\n' + envLines : ''}${pathExample ? '\n' + pathExample : ''}\n\ncurl --request ${method.toUpperCase()} \\\n--url "${effectiveBaseUrl}${endpoint}${entry.query ? `?${entry.query}` : ''}"`
            return headersExample ? `${entryCurl}" \\\n${headersExample + timeoutHeader + ` \\\n--header "Content-Type: application/json"`}` : `${entryCurl}"`
        }
        if (validEntries.length === 1) {
            return (
                <CodeBlock title={getExampleLabel(validEntries[0], 0)} className="language-bash rest-spec-example-code" children={entryReq(validEntries[0])} />
            )
        }
        const r = getRandomString(5)
        const defaultValue = getExampleLabel(validEntries[0], 0).toUpperCase()
        const [ selected, setSelected ] = useState(defaultValue)
        const availableLabels = validEntries.map((entry, index) => getExampleLabel(entry, index).toUpperCase())
        if (availableLabels.length > 0 && !availableLabels.includes(selected)) {
            setSelected(availableLabels[0])
        }
        return (
            <div className={styles.tabs} style={{ marginTop: '1rem' }}>
                {validEntries.map((entry, index) => {
                    return (
                        <Tab key={index}
                            name={"reqExamples" + '-' + r}
                            id={index}
                            content={{ type: 'reqs', label: getExampleLabel(entry, index), value: entryReq(entry) }}
                            lang={lang}
                            target={target}
                            selected={selected}
                            setSelected={setSelected} />
                    )
                })}
            </div>
        )
    }

    if (!requestBody) {
        return (
            <CodeBlock className="language-bash" children={req} />
        )
    }

    if (requestBody?.content['application/json']?.examples) {
        const r = getRandomString(5)
        const examples = requestBody.content['application/json'].examples
        const validKeys = Object.keys(examples).filter(key => {
            var condition = true

            if (Object.keys(examples[key]).includes('x-include-target')) {
                condition = examples[key]["x-include-target"].includes(target)
            }

            if (Object.keys(examples[key]).includes('x-target-lang')) {
                condition = condition && examples[key]["x-target-lang"] === lang
            }

            if (Object.keys(examples[key]).includes('x-target-request')) {
                condition = condition && examples[key]["x-target-request"] === selectedRequest
            }

            return condition
        })

        // Handle case where no valid keys are found
        const defaultValue = validKeys.length > 0 ? getExampleLabel(examples[validKeys[0]], validKeys[0]).toUpperCase() : ''
        const availableLabels = validKeys.map(key => getExampleLabel(examples[key], key).toUpperCase())
        const [ selected, setSelected ] = useState(defaultValue)

        // Only update selection if there are available labels and current selection is invalid
        if (availableLabels.length > 0 && !availableLabels.includes(selected)) {
            setSelected(availableLabels[0])
        }

        if (validKeys.length === 1) {
            const key = validKeys[0]
            const label = getExampleLabel(examples[key], key)
            return (
                <div className={styles.singleExample}>
                    <CodeBlock title={label} className="language-bash rest-spec-example-code" children={`${req} \\\n-d '${JSON.stringify(examples[key].value, null, 4)}'`} />
                </div>
            )
        }

        return (
            <div className={styles.tabs} style={{ marginTop: '1rem' }}>
                {validKeys.map((key, index) => {
                    return (
                        <Tab key={index}
                            name={"reqExamples" + '-' + r}
                            id={parseInt(key)}
                            content={{ type: 'reqs', label: getExampleLabel(examples[key], key), value: `${req} \\\n-d '${JSON.stringify(examples[key].value, null, 4)}'` }}
                            lang={lang}
                            target={target}
                            selected={selected}
                            setSelected={setSelected} />
                    )
                })}
            </div>
        ) 
    }
}

// The request body section reads its JSON schema in several places; merging
// allOf once up front lets every reader see the schema the allOf denotes.
const withMergedJsonSchema = (body) => {
    const media = body?.content?.['application/json']
    if (!media?.schema?.allOf) {
        return body
    }

    return {
        ...body,
        content: {
            ...body.content,
            'application/json': { ...media, schema: mergeAllOf(media.schema) },
        },
    }
}

export default function RestSpecs(props) {
    const { 
        summary, 
        tags, 
        parameters, 
        requestBody: rawRequestBody,
        responses,
        description, 
        deprecated,
    } = props.specs;
    const requestBody = withMergedJsonSchema(rawRequestBody)

    const target = props.target
    const lang = props.lang ? props.lang : 'en-US'
    const admonitions = props.specs['x-admonition']
    const baseUrls = props.specs['x-base-urls']
    const endpoint = props.endpoint.replaceAll('{', '${')
    const [ selectedBaseUrl, setSelectedBaseUrl ] = useState(() =>
        target === 'zilliz' && Array.isArray(baseUrls) && baseUrls.length > 0 ? baseUrls[0] : null
    )
    const selectedBaseUrlVar = selectedBaseUrl?.shell?.match(/export\s+(\w+)=/)?.[1]
    const exampleBaseUrl = selectedBaseUrlVar ? `\${${selectedBaseUrlVar}}` : selectedBaseUrl?.url
    const runtimeChannel = useRuntimeReleaseChannel()
    const validParams = parameters ? parameters.filter(param => {
        if (param?.['x-include-target'] && !param['x-include-target'].includes(target)) return false
        if (!includesLang(param, lang)) return false
        if (param?.['x-base-url-target']) {
            const currentKey = selectedBaseUrl?.key
            if (!currentKey || !param['x-base-url-target'].includes(currentKey)) return false
        }
        if (!isVisibleInChannel(param, runtimeChannel)) return false
        return true
    }) : []

    // The description may carry the after-endpoint marker: the intro stays in
    // the slot above the method/endpoint header, the tail moves into the
    // collapsible drawer attached below it (.afterEndpoint is a slot hook —
    // the design is the endpoint-header drawer in index.module.css, not the
    // alert banner).
    const { intro, afterEndpoint } = splitAfterEndpoint(getLocalizedDescription(props.specs, lang))
    const short = textFilter(intro, target, lang)
    // The tail's <details> is tagged .restTail so the scoped drawer styles
    // (same card family as the endpoint bar: subtle stroke, off-white tint,
    // neutral ink) win the site-wide .markdown details rules on specificity
    // alone — the global system keeps owning the chevron mask and open-state
    // rotation. The post-summary content is wrapped in .restTailBody (a
    // size-contained scroll surface) so the wide policy table never inflates
    // the joined unit's intrinsic width — the summary sentence is the width
    // driver. If the authored tail ever lacks a summary, the raw details is
    // left unwrapped and the bare-table CSS fallback still applies.
    let afterEndpointHtml = ''
    if (afterEndpoint) {
        let html = textFilter(afterEndpoint, target, lang).replace('<details>', '<details class="restTail">')
        const open = html.indexOf('</summary>')
        const close = html.lastIndexOf('</details>')
        if (open !== -1 && close > open) {
            html = html.slice(0, open)
                + '</summary><div class="restTailBody">'
                + html.slice(open + '</summary>'.length, close)
                + '</div>'
                + html.slice(close)
        }
        afterEndpointHtml = html
    }
    // Drawer motion: expanding the policy reference grows the joined unit from
    // its hugging width to the full column while the body unfolds by height;
    // closing reverses both before the native open state is released. The
    // native <details> toggle is intercepted so the two dimensions animate
    // together — without WAAPI, or under prefers-reduced-motion, the native
    // instant toggle runs and the CSS :has(details[open]) width state applies
    // unchanged (see index.module.css).
    const afterEndpointRef = React.useRef(null)
    React.useEffect(() => {
        const container = afterEndpointRef.current
        const wrapper = container?.parentElement
        if (!container || !afterEndpointHtml || !wrapper || typeof wrapper.animate !== 'function') return undefined
        if (typeof window.matchMedia === 'function'
            && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
        const easing = 'cubic-bezier(0.2, 0.8, 0.2, 1)'
        let animating = false
        const onSummaryClick = (event) => {
            const summary = event.target && typeof event.target.closest === 'function'
                ? event.target.closest('summary')
                : null
            if (!summary || !container.contains(summary)) return
            const details = summary.closest('details')
            if (!details) return
            // One transition at a time; a click mid-flight never toggles.
            event.preventDefault()
            if (animating) return
            const body = details.querySelector('.restTailBody') || details.querySelector('summary + div')
            const settle = (animations) => {
                Promise.all(animations.map(a => a.finished.catch(() => {}))).then(() => { animating = false })
            }
            if (details.hasAttribute('open')) {
                // Close: collapse the body, shrink the unit back to its hugging
                // width (the size-contained body keeps that width stable), and
                // release the native open state only once both have landed.
                animating = true
                const startWidth = wrapper.offsetWidth
                wrapper.style.width = 'fit-content'
                const endWidth = wrapper.offsetWidth
                wrapper.style.width = `${startWidth}px`
                const widthAnim = wrapper.animate(
                    [{ width: `${startWidth}px` }, { width: `${endWidth}px` }],
                    { duration: 220, easing },
                )
                widthAnim.onfinish = () => { wrapper.style.width = '' }
                const animations = [widthAnim]
                if (body) {
                    body.style.overflow = 'hidden'
                    const bodyAnim = body.animate(
                        [{ height: `${body.offsetHeight}px` }, { height: '0px' }],
                        { duration: 200, easing },
                    )
                    bodyAnim.onfinish = () => {
                        body.style.overflow = ''
                        details.removeAttribute('open')
                    }
                    animations.push(bodyAnim)
                } else {
                    details.removeAttribute('open')
                }
                settle(animations)
            } else {
                // Open: pin the current width, reveal the body by height while
                // the unit grows to the full column, then clear the pins so the
                // CSS states (100% under :has) take over.
                animating = true
                const startWidth = wrapper.offsetWidth
                const fullWidth = wrapper.parentElement ? wrapper.parentElement.clientWidth : startWidth
                wrapper.style.width = `${startWidth}px`
                details.setAttribute('open', '')
                const animations = []
                if (body) {
                    body.style.overflow = 'hidden'
                    const bodyAnim = body.animate(
                        [{ height: '0px' }, { height: `${body.scrollHeight}px` }],
                        { duration: 240, easing },
                    )
                    bodyAnim.onfinish = () => { body.style.overflow = '' }
                    animations.push(bodyAnim)
                }
                const widthAnim = wrapper.animate(
                    [{ width: `${startWidth}px` }, { width: `${fullWidth}px` }],
                    { duration: 260, easing },
                )
                widthAnim.onfinish = () => { wrapper.style.width = '' }
                animations.push(widthAnim)
                settle(animations)
            }
        }
        container.addEventListener('click', onSummaryClick, true)
        return () => container.removeEventListener('click', onSummaryClick, true)
    }, [afterEndpointHtml])
    const headerParams = validParams ? validParams.filter(param => param.in === 'header') : []
    const headersExample = headerParams.map(param => `--header "${param.name}: ${param.example}"`).join(' \\\n').replace(/{{/g, '${').replace(/}}/g, '}')
    const pathParams = validParams ? validParams.filter(param => param.in === 'path') : []
    const pathExample = pathParams.map(param => {
        param = chooseParamExample(param, lang, target)
        return `export ${param.name}="${param.example}"`
    }).join('\n')
    const queryParams = validParams ? validParams.filter(param => param.in === 'query') : []
    const queryExample = queryParams.map(param => {
        param = chooseParamExample(param, lang, target)
        return (param.required ? `${param.name}=${param.example}` : '')
    }).filter(param => param !== '').join('&')
    const responseEntries = getResponseEntries(responses)
    const responseStatusKey = responseEntries.map(({ status }) => status).join(',')
    const defaultResponseStatus = getDefaultResponseStatus(responses)
    const [ selectedResponseStatus, setSelectedResponseStatus ] = useState(defaultResponseStatus)
    const selectedResponseEntry = responseEntries.find(({ status }) => status === selectedResponseStatus) || responseEntries[0]
    const selectedHttpResponse = selectedResponseEntry?.response
    const responseMediaType = selectedHttpResponse?.content?.['application/json']
    const responseSchema = mergeAllOf(responseMediaType?.schema)
    const responseExample = responseMediaType?.examples
    const responseDescription = selectedHttpResponse?.['x-i18n']?.[lang]?.description ?? selectedHttpResponse?.description

    const [ selectedRequest, setSelectedRequest ] = useState("OPTION 1")
    const [ selectedResponse, setSelectedResponse ] = useState("OPTION 1")

    useEffect(() => {
        if (defaultResponseStatus && !responseEntries.some(({ status }) => status === selectedResponseStatus)) {
            setSelectedResponseStatus(defaultResponseStatus)
        }
    }, [defaultResponseStatus, selectedResponseStatus, responseStatusKey])

    const handleMultipleRequests = (value) => {
        setSelectedRequest(value.toUpperCase())
    }

    const handleMultipleResponses = (value) => {
        setSelectedResponse(value.toUpperCase())
    }

    return (
        <>
            <div>
                <div className={styles.specLayout}>
                    <div className={styles.introBlock}>
                        <Admonitions admonitions={admonitions} lang={lang} />
                        { deprecated && <Admonition type="danger" title={i18n[lang]["admonition.title"]}>
                            <div dangerouslySetInnerHTML={{ __html: i18n[lang]["admonition.deprecated"] }} />
                        </Admonition> }
                        <div style={{ marginBottom: '1rem' }} dangerouslySetInnerHTML={{__html: short}} />
                        <div className={afterEndpointHtml ? `${styles.introEndpoint} ${styles.introEndpointJoined}` : styles.introEndpoint}>
                            <RestHeader
                                method={props.method}
                                endpoint={props.endpoint}
                            />
                            { afterEndpointHtml && <div className={styles.afterEndpoint} ref={afterEndpointRef} dangerouslySetInnerHTML={{__html: afterEndpointHtml}} /> }
                        </div>
                    </div>
                </div>
                <div className={styles.specLayout}>
                    <BaseURL endpoint={props.endpoint} lang={lang} target={target} baseUrls={target === 'zilliz' ? baseUrls : null} onBaseUrlChange={setSelectedBaseUrl} />
                    { (validParams.length > 0 || requestBody) && <>
                        <section>
                            { validParams.length > 0 && <section>
                                <div className={styles.sectionHeader}>
                                    <span>{i18n[lang]['section.parameters']}</span>
                                </div>
                                { headerParams.length > 0 && headerParams.map((param, index) => {
                                    param = chooseParamExample(param, lang, target)
                                    return (
                                        <Param
                                            key={index}
                                            lang={lang}
                                            target={target}
                                            name={param.name}
                                            description={param.description}
                                            type={param.schema.type}
                                            required={param.required}
                                            example={param.example}
                                            inProp={param.in}
                                            enums={param.schema.enum}
                                            x_i18n={param["x-i18n"]}
                                            admonitions={param['x-admonition']}
                                            availability={param['x-zilliz-availability'] ?? param.schema?.['x-zilliz-availability']} />
                                    )
                                })}
                                { pathParams.length > 0 && pathParams.map((param, index) => {
                                    param = chooseParamExample(param, lang, target)
                                    return (
                                        <Param
                                            key={index}
                                            lang={lang}
                                            target={target}
                                            name={param.name}
                                            description={ param["x-i18n"]?.[lang]?.description ? param["x-i18n"]?.[lang]?.description : param.description }
                                            type={param.schema.type}
                                            required={param.required}
                                            example={param.example}
                                            inProp={param.in}
                                            enums={param.schema.enum}
                                            admonitions={param['x-admonition']}
                                            availability={param['x-zilliz-availability'] ?? param.schema?.['x-zilliz-availability']} />
                                    )
                                })}
                                { queryParams.length > 0 && queryParams.map((param, index) => {
                                    param = chooseParamExample(param, lang, target)
                                    return (
                                        <Param
                                            key={index}
                                            lang={lang}
                                            target={target}
                                            name={param.name}
                                            description={ param["x-i18n"]?.[lang]?.description ? param["x-i18n"]?.[lang]?.description : param.description }
                                            type={param.schema.type}
                                            required={param.required}
                                            example={param.example}
                                            inProp={param.in}
                                            enums={param.schema.enum}
                                            admonitions={param['x-admonition']}
                                            availability={param['x-zilliz-availability'] ?? param.schema?.['x-zilliz-availability']} />
                                    )
                                })}
                            </section>}
                            { requestBody && <section>
                                <section>
                                    <div className={styles.sectionHeader}>
                                        <span>{i18n[lang]['section.request.body']}</span>
                                        { Object.keys(requestBody.content).includes('application/json') && <span className={styles.sectionMeta}>
                                            application/json</span>}
                                    </div>
                                    <div style={{ margin: '1rem' }} />
                                    { requestBody.content['application/json']?.schema?.type === 'object' && <Properties properties={requestBody.content['application/json'].schema.properties} 
                                        requiredFields={requestBody.content['application/json'].schema.required} 
                                        target={target}
                                        lang={lang} /> }
                                    { requestBody.content['application/json']?.schema?.type === 'array' && <Items name="[]requestBody"
                                        description= {requestBody.content['application/json'].schema.description}
                                        obj={requestBody.content['application/json'].schema.items}
                                        required={requestBody.content['application/json'].schema.items.required}
                                        lang={lang}
                                        target={target} /> }
                                    { requestBody.content['application/json']?.schema?.anyOf && <AnyOf name="requestBody"
                                        arr={requestBody.content['application/json'].schema.anyOf}
                                        lang={lang}
                                        target={target}
                                        onValueChange={handleMultipleRequests}
                                        x_i18n={requestBody.content['application/json'].schema["x-i18n"]} /> }
                                    { requestBody.content['application/json']?.schema?.oneOf && <OneOf name="requestBody"
                                        arr={requestBody.content['application/json'].schema.oneOf} 
                                        lang={lang}
                                        target={target}
                                        onValueChange={handleMultipleRequests}
                                        x_i18n={requestBody.content['application/json'].schema["x-i18n"]} /> }
                                    { requestBody.content['application/json']?.schema?.type !== 'object' && requestBody.content['application/json']?.schema?.type !== 'array' 
                                     && !Object.keys(requestBody.content['application/json'].schema).includes('anyOf') && !Object.keys(requestBody.content['application/json'].schema).includes('oneOf') && <Primitive name="requestBody"
                                        obj={requestBody.content['application/json'].schema}
                                        lang={lang}
                                        target={target} /> }
                                </section>
                            </section>}
                        </section>
                        <section className={styles.exampleContainer}>
                            {/* <CodeBlock className="language-bash" children={req} /> */}
                            <ExampleRequests endpoint={endpoint}
                                method={props.method}
                                headersExample={headersExample}
                                pathExample={pathExample}
                                queryExample={queryExample}
                                requestBody={requestBody}
                                requestExamples={props.specs['x-request-examples']}
                                lang={lang}
                                target={target}
                                selectedRequest={selectedRequest}
                                baseUrl={exampleBaseUrl}
                                selectedBaseUrl={selectedBaseUrl} />
                        </section>
                    </>}
                </div>
                
                { responseEntries.length > 0 && <div className={styles.specLayout}>
                    <section>
                        <div className={styles.sectionHeader}>
                            <span>{i18n[lang]['section.responses']}</span>
                            { selectedResponseEntry && <span className={styles.sectionMeta}>
                                {selectedResponseEntry.status}{selectedResponseEntry.label && ` ${selectedResponseEntry.label}`}
                                {responseMediaType && ' - application/json'}
                            </span>}
                        </div>
                        <div style={{ margin: '1rem' }} />
                        { responseEntries.length > 1 && <div className={styles.responseStatuses} role="group" aria-label={i18n[lang]['section.responses']}>
                            {responseEntries.map(({ status, label }) => <button
                                key={status}
                                type="button"
                                className={status === selectedResponseEntry?.status ? styles.responseStatusActive : styles.responseStatus}
                                onClick={() => setSelectedResponseStatus(status)}>
                                <span>{status}</span>
                                {label && <span className={styles.responseStatusLabel}>{label}</span>}
                            </button>)}
                        </div> }
                        { responseDescription && <div className={styles.responseDescription} dangerouslySetInnerHTML={{__html: textFilter(responseDescription, target, lang)}} /> }
                        { responseSchema?.anyOf && <AnyOf name="responses"
                            arr={responseSchema.anyOf}
                            lang={lang}
                            target={target}
                            onValueChange={handleMultipleResponses}
                            x_i18n={responseSchema["x-i18n"]} /> }
                        { responseSchema?.oneOf && <OneOf name="responses"
                            arr={responseSchema.oneOf}
                            lang={lang}
                            target={target}
                            onValueChange={handleMultipleResponses}
                            x_i18n={responseSchema["x-i18n"]} /> }
                        { responseSchema?.type === 'object' && <Properties properties={responseSchema.properties}
                            requiredFields={responseSchema.required}
                            lang={lang}
                            target={target} /> }
                        { responseSchema?.type === 'array' && <Items name="responses[]"
                            description={responseSchema.description}
                            obj={responseSchema.items}
                            required={responseSchema.items?.required}
                            lang={lang}
                            target={target} /> }
                        { responseSchema && responseSchema.type !== 'object' && responseSchema.type !== 'array'
                         && !responseSchema.anyOf && !responseSchema.oneOf && <Primitive name="responses"
                            obj={responseSchema}
                            lang={lang}
                            target={target} /> }
                        { !selectedHttpResponse?.content && <p className={styles.emptyResponse}>{i18n[lang]['response.no.content']}</p> }
                    </section>
                    { responseExample && <section className={styles.exampleContainer}>
                        <ExampleResponses
                            examples={responseExample}
                            schema={responseSchema}
                            lang={lang} 
                            target={target}
                            selectedResponse={selectedResponse} />
                    </section> }
                </div>}
            </div>
        </>)
}
