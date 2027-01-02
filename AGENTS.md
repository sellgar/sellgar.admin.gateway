# @gateway/admin

`gateways/admin` - административный gateway. Он обслуживает admin-клиент,
подключает identity/product/file API и содержит admin-only HTTP-инфраструктуру:
cookie/session auth, CORS, guards и общий exception filter.

## Что здесь находится

- `code/src/main.ts` - HTTP bootstrap, CORS из `ORIGINS`, global validation pipe,
  exception filter и RMQ consumers identity/realtime events.
- `code/src/app.module.ts` - композиция admin API, auth/session/token модулей, product v2 API и общих сервисов.
- `code/src/api/identity_srv` - admin adapter к `services/identity_srv`; внутри
  `api/*` лежат внешние контракты, а `helpers/session-auth` содержит
  gateway-side session auth обвязку.
- `code/src/api/product_srv/v2` - admin-контракты управления каталогом.
- `code/src/api/shop_srv/v1` - admin HTTP-контракт магазинов; сейчас сохраняет публичный route `/v2/shops`, но ходит в `SHOP_COMMAND_SERVICE`.
- `code/src/api/fulfillment_srv/v1` — административные справочники способов получения, независимых ПВЗ и их подключений к магазинам; владелец — Fulfillment.
- `code/src/api/store_srv/v1` - admin HTTP-контракты продаваемых товаров, цен,
  валют и складских данных; не смешивать с `product_srv/v2`.
- `code/src/api/cart_srv/v1` - отдельная ветка просмотра и изменения состава корзин;
  `ApiCartV1Module`, `CART_COMMAND_SERVICE`, очередь `AMQP_CART_SRV_COMMAND_QUEUE`.
- `code/src/api/realtime` - преобразование доменных events в единый
  `realtime.delivery.requested.v1`; payload нормализуется из доменного события, без RPC; запись уведомления присоединяется к транзакции общего inbox.
- `code/src/api/file_srv/v1` - admin-доступ к файловому сервису.
- `code/src/common` - только общая инфраструктура gateway, сейчас exception filter.

## Правила изменений

- `GET /v2/properties` передаёт в Product `search`, `sortBy`, `sortDirection`,
  `limit`, `nextToken`. search ограничен 256 символами; сортировка принимает
  только name/code/createdAt/updatedAt/relevance и asc/desc. Поиск и состав
  результата определяет Product service, gateway не фильтрует коллекцию.

- Сохраняйте admin-специфичную HTTP/session обвязку в gateway-слое, но не
  переносите сюда владение сущностями identity/product.
- При изменении auth/session/token сверяйте одноименные сервисы в `services/identity_srv`.
- При изменении product/file endpoint сверяйте сервис-владелец и DTO на стороне `services/product_srv` или `services/file_srv`.
- В ответе Product service имя изображения бренда находится в `images[].image.fileName`; admin Entity преобразует его в публичное `images[].fileName`.
- ProductEntity сохраняет вложенный `brand` из Product service в HTTP и realtime:
  полная BrandEntity, включая наименование и изображения. `brandCode` остаётся
  идентификатором; gateway не делает отдельных запросов для обогащения брендом.
- `/v2/shops` является HTTP-контрактом admin gateway, но сервис-владелец домена shop - `services/shop_srv`.
- `addresses[].uuid` сохраняется при обновлении Shop. Новый адрес передаётся без UUID; UUID магазина в path не заменяет UUID его адресов.
- `/v1/fulfillment` работает под существующей Admin-сессией. HTTP body содержит стабильный commandId, версии — строки; автор берётся из сессии, контекстные UUID — из path. Источник данных — `AMQP_FULFILLMENT_SRV_COMMAND_QUEUE`. Внешние перевозчики этим API не авторизуются.
- Store routes должны ходить в `store_srv`, а catalog routes - в `product_srv`.
  Не возвращайте store/price/currency через product adapter после разделения
  сервисов.
- Для preview/download файлов в admin UI используйте защищенный `GET /v1/files/:uuid`.
  Не делайте этот endpoint публичным ради картинок и не добавляйте `deviceId`
  или другие auth-данные в query string.
- Изображения товара в admin API относятся к варианту товара:
  `POST /v2/variants/:uuid/images` и
  `DELETE /v2/variants/:uuid/images/:imageUuid`.
- Не превращайте `code/src/common` или `helpers` в свалку feature-specific файлов:
  helper должен иметь понятного владельца и короткую структуру.
- Не меняйте RMQ queues/exchange без проверки `.env` контракта и потребителей событий.
- Не публикуйте domain events напрямую в Socket Gateway. Admin Gateway сохраняет
  исходный `eventUuid`, нормализует payload в admin-facing Entity и публикует
  только transport-neutral delivery request.

## Проверка

Основная проверка из `code/`: `yarn build:deployment`.

Для auth/session unit-тестов: `yarn workspace @gateway/admin test --runInBand`.

## Учетные записи Store

Store API возвращает offers[].records[]: uuid, article, clarifications[]
(position/value) и inventory (recordUuid, quantity, reserved, available, version).
Артикул и остаток принадлежат учетной записи. У товара/связи варианта их нет.
Каталог — product_srv; нельзя обращаться к прежнему product API или
возвращать старый offer_inventory контракт.

Команды учета HTTP: POST /v2/store/products/records/:recordUuid/inventory/
receipt, write-off, adjust. expectedVersion — версия record_inventory.
PATCH /v2/store/products/:uuid изменяет метаданные/записи, но не остатки.
POST /v2/store/products/catalog/:productUuid/synchronize делает один запрос
актуального снимка каталога, без опросов.

## Категории Store

`GET /v2/store/categories/tree` передаёт `store.category.getTree {}`
в Store и валидирует `{ nodes }`. Категории — общее дерево Store, без shopUuid.
`GET /v2/store/categories/:uuid` читает карточку; POST создаёт, PATCH /:uuid
сохраняет поля и родителя атомарно. Body: name, description, parentUuid,
необязательные code/images; правка требует expectedVersion. UUID берётся из path.

Code — сохраняемый сегмент адреса, 1–256 символов, строчные латинские буквы,
цифры и дефисы между ними. DTO обрезает края и отклоняет null/пустой/невалидный
код. Генерация, уникальность и сохранение при rename принадлежат Store.
Ответы/новые события передают code; отсутствие code допускается только для
совместимости с историческими событиями и прежней версией Store при rollout.

## Плоские фильтры Store

GET `/v2/store/products` принимает search, shopUuid, productUuid,
productStatus, productShowing, variantStatus, variantShowing, quantityMin/Max,
reservedMin/Max, availableMin/Max. HTTP DTO строго преобразует true/false и целые
числа; проверяет статусы, границы и min <= max. Тот же query передается в Store.
Текстовый search — только FTS по согласованным полям, без ILIKE/LIKE.
Списочный query также передаёт `sortBy=name|price|createdAt|updatedAt` и `sortDirection=asc|desc`;
другие значения отклоняются. Порядок и cursor определяет Store, gateway не сортирует ответ.
Списочные ответы исключают архив на стороне Store; Store Product может
содержать offers=[] после SQL-отбора. GET `/v2/store/products/:uuid` принимает
только UUID и передаёт `{ uuid }` в store.product.getByUuid. Он возвращает полный
состав товара, включая архивные/скрытые варианты и все остатки. Query списка
не применяется к получению карточки. Read Entity принимает пустую коллекцию.
Ограничение минимум одного предложения относится к команде создания, а не к чтению.

События store.category.created/updated из outbox нормализуются RealtimeHandler
в CategoryEntity и delivery channel categories с исходным eventUuid.

## Категории товара Store

- Store Product связан с несколькими конечными категориями общего дерева.
- categoryUuids в create/update задаёт полный набор; [] очищает, отсутствие поля в PATCH сохраняет привязки.
- Все изменения, версия и outbox фиксируются одной транзакцией. Отсутствующие категории, ветви и дубли отклоняются.

## Корзины

`/v1/carts` находится под общим SessionAuthGuard. GET списка/карточки использует
`cart.admin.getAll/getByUuid`, не создает корзин и позволяет просмотреть закрытые.
POST `/:uuid/items`, PATCH/DELETE `/:uuid/items/:recordUuid` вызывают только
`cart.admin.item.add/setQuantity/remove`. Cart определяет владельца и магазин
существующей корзины сам; HTTP body не задает ownerUuid/shopUuid/cartUuid.
Gateway добавляет idempotencyKey внутренней RMQ-команде; в HTTP body ключа нет.
PATCH/DELETE требуют version строки.
Checkout, завершение оформления и закрытие владельца через HTTP не открываются.
Список и карточка получают owner непосредственно из Cart service, который хранит
минимальную локальную проекцию Identity. Gateway валидирует OwnerEntity и не вызывает
identity.owner.get/getMany. Список и карточка имеют Cache-Control: no-store;
публичных Identity owner endpoints нет.

## Порядок учётных записей

- `AccountingRecord.order` — неотрицательное целое, уникальное внутри оффера. Store возвращает records по order; дата и UUID не задают отображение.
- Metadata-команда принимает order у записи; отсутствие сохраняет текущий порядок, новая запись без order добавляется в конец. Перестановка сохраняется атомарно с версией Store Product и событием; идентичность и остатки не меняются.

- Внутренний commandId для Store/Category mutations генерирует gateway. HTTP DTO не требует его от frontend; клиентское значение не используется.

## Цена учётки

Цена и история находятся в records[].currentPrice / records[].prices, запись идентифицируется recordUuid.
Общей редактируемой цены оффера нет. priceRange (min/max/currency) приходит из Store;
BFF не рассчитывает собственный диапазон. Store Product schemaVersion=3, Inventory v2.

## Контракт CI/CD

- Отдельный Docker target `tests` и job `unit` обязательны; сборка и деплой зависят от успешных юнит-тестов.
- Отдельный migration image применяется job migrate до приложения.
- CI/CD и конфигурация описаны в разделе «CI и доставка» README. Python/smoke wrappers удалены; команды Helm/kubectl видны в общих workflows.

## Заказы

- `api/order_srv/v1` открывает только административный `/v1/orders`: список, карточку, POST reduce/cancel/fulfill/return/restock/refund. Buyer capability и клиентская сессия не заменяют Admin auth.
- Все сотрудники, допущенные в Admin, могут управлять заказами/возвратами по прямому решению пользователя. Автор берётся только из проверенного `request.user.uuid`. Роли Identity не меняются.
- HTTP команды принимают стабильный клиентский commandId, expectedVersion, reason и при необходимости quantities. Gateway не генерирует новый ключ повтора и не принимает денежную сумму от UI. Order определяет последствия и возвращает актуальную карточку/операции.
- Ответы Orders помечаются `Cache-Control: no-store`: контакты и расчёты не кешируются HTTP-клиентом/прокси.
- `management` содержит серверные текущие количества, subtotal и итоги; `operations` доступны только административной карточке. Личные capability/access hashes не публикуются.
- Обязательная очередь: `AMQP_ORDER_SRV_COMMAND_QUEUE`; dev Helm values используют `order_srv.command.queue`, как Order service. Бизнес-данные и FSM принадлежат Order, резерв — Store, денежные операции — Payment.

- OrderEntity передаёт и внутренний `uuid`, и публичный `externalUuid` вида
  `7K3M-9R2D`. Admin-маршруты и команды остаются на UUID; поиск по внешнему номеру
  выполняет Order service.

- `POST /v1/orders/:uuid/adjust` передаёт полный целевой набор количеств Order.
  Увеличение/уменьшение до оплаты разрешает только FSM владельца. `reduce` остаётся
  отказом от оплаченных, ещё не выданных позиций; gateway не считает суммы/остатки.

- Store sortBy=price передаётся сервису без сортировки в gateway: MIN текущих
  отфильтрованных цен при asc, MAX при desc, отсутствие цены — в конце.

- Order принимает `partially_returned` и `returned` как серверные статусы
  оформленного частичного/полного возврата. Они не вычисляются по сумме,
  refundedAmount или наличию товара на складе. Финансовый исход не подменяет их.

- Admin Orders owner и operations[].actor приходят из локальных проекций Order service.
  Gateway проверяет типизированный ответ, не обогащает его данными Identity.
- Staff auth/session/profile остаются прямыми Identity-контрактами: это проверка
  собственной админской сессии, а не чтение данных владельца чужого бизнес-объекта.
- `scripts/smoke-identity-realms.cjs` вызывается из локальных Identity integration tests:
  настоящий HTTP sign-in/profile/renew/sign-out поверх реального RMQ Identity.

## Получение магазина

- Два независимых справочника Fulfillment: свободно создаваемые способы и ПВЗ с собственным адресом.
- `GET /v1/fulfillment/shops/:shopUuid/method-settings[/:methodCode]` и
  `pickup-point-settings[/:uuid]` возвращают записи справочника с nullable настройкой магазина.
- PUT settings принимает изменения обоих списков одним commandId и делегирует одну атомарную команду Fulfillment; actor из сессии.
- PUT options/:methodCode и pickup-points/:uuid изменяет только связь, не справочник.
- Глобальные GET|POST /methods и /pickup-points, GET|PATCH их карточек.
- `/v1/fulfillment/shop-summaries` — одно пакетное чтение до 100 UUID для сведений в списке магазинов.
- Нет carrier routes/Entity, чтений адресов Shop и создания ПВЗ внутри магазина.
- Все ответы под существующей Admin session, no-store. Вложенные Entity проверяются явно.

- Способы получения — закрытые pickup/courier, читаются в shop method-settings. `/v1/fulfillment/methods` и команды CRUD справочника удалены. Включение способов в магазине и CRUD общих ПВЗ сохраняются.

- Доступность ПВЗ определяется только подключением к магазину при включённом самовывозе. Глобального enabled у записи справочника нет: он удалён из модели, команд и интерфейса. Закрытие ПВЗ требует отдельного процесса и этим флагом не моделируется.

## Изображение категории Store

POST/PATCH /v2/store/categories поддерживают JSON и тот же multipart payload +
image:<localId>, что Brand. Переиспользуются ImageUploadModule/Service и
MultipartJsonInterceptor; CategoryService владеет только orchestration команды Store.
Images[]: imageUuid/source/path/fileName для сохранённой ссылки, localId для новой загрузки, sortOrder; максимум одна запись категории.
Отсутствие поля в PATCH сохраняет фото, [] удаляет связь. Ссылка и code сохраняются
атомарно в Store. Файлы откатываются при ошибке загрузки/подтверждённом отказе;
при неопределённом результате RPC новый файл не удаляется, поскольку commit мог
состояться. Замена связи не удаляет старый S3-объект.
HTTP/realtime CategoryEntity передаёт images[{imageUuid,source,path,fileName,sortOrder}],
историческое отсутствие поля нормализуется в [].

## Единый File

API_FILE_SRV указывает на File: загрузка, обработка image/raw, metadata и S3 принадлежат ему.
API_MEDIA_SRV и AMQP_MEDIA_SRV_COMMAND_QUEUE не нужны. /images/:uuid обслуживает File;
CDN остаётся публичным путём изображений. Admin ImageUploadService переиспользует FileGateway:
один POST /internal/files вместо Media upload + file.create; rollback — только file.delete.
File-события/проекции удалены. Сохраняются доменные source/path/fileName, новый imageUuid не равен File uuid. URL строится через CDN /files/<path> или берётся напрямую для external.

## Текущая унификация messaging

Общий @sellgar/outbox владеет приёмом, повторами, блокировками и публикацией.
Gateway владеет своей БД admin_gw, миграцией src/migrations/1798895000000-unified-inbox-outbox.ts
и нормализацией payload. Сохранение уведомления выполняется в переданном EntityManager.
HTTP-модули не зависят от фонового realtime-модуля. Миграции применяются до старта.
CI собирает общую библиотеку; миграционный образ применяется до приложения.
Текущий Socket gateway предназначен для Admin; отдельный Client Socket — будущая задача.
Существующий приватный Cart-transport сохранён без расширения.

- Новые category events schemaVersion=3 не содержат shopUuid. Накопленные v2 также принимаются; HTTP/realtime публикуют общий контракт без магазина.
