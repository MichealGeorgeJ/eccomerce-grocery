import Elysia, { t } from "elysia";
import { Address } from "../../models/user/address-model";
import { User } from "@/models/user-model";

export const addressController = new Elysia({
  prefix: "/address",
  detail: {
    tags: ["User - Address"],
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
})
  .post('/', async ({ body, set }) => {
    const { receiverName, receiverMobile, flatorHouseno, area, landmark, addressType, isPrimaryAddress, userId, pincode, city, state } = body
    try {
      try {
        if (isPrimaryAddress) {
          await Address.updateMany({ userId }, { isPrimaryAddress: false })
        }
      } catch (error) {
        console.log(error)
      }

      const address = new Address({
        receiverName,
        receiverMobile,
        flatorHouseno,
        area,
        landmark,
        addressType,
        isPrimaryAddress,
        userId,
        pincode,
        city,
        state,
        country: 'India'
      })


      const user = await User.findById(userId)
      if (!user) {
        set.status = 404
        return {
          message: "User not found",
          status: false
        }
      }

      user.address = address._id
      await user.save()

      await address.save()

      return {
        message: "Address added successfully",
        data: address,
        status: true
      }
    } catch (error) {
      console.log(error)
      set.status = 400
      return {
        message: "Failed to add address",
        status: false,
        error: error instanceof Error ? error.message : "Unknown error"
      }
    }
  }, {
    body: t.Object({
      receiverName: t.String(),
      receiverMobile: t.String(),
      flatorHouseno: t.String(),
      area: t.String(),
      landmark: t.String(),
      addressType: t.String(),
      isPrimaryAddress: t.Boolean(),
      userId: t.String(),
      pincode: t.String(),
      city: t.String(),
      state: t.String()
    })
  })
  .put('/:id', async ({ params, body, set }) => {
    const { id } = params
    const { receiverName, receiverMobile, flatorHouseno, area, landmark, addressType, isPrimaryAddress, pincode, city, state } = body
    try {
      if (!id) {
        set.status = 400
        return {
          message: "All fields are required",
          status: false
        }
      }

      const address = await Address.findById(id)
      if (!address) {
        set.status = 404
        return {
          message: "Address not found",
          status: false
        }
      }

      if (isPrimaryAddress) {
        await Address.updateMany({ userId: address.userId }, { isPrimaryAddress: false })
      }

      address.receiverName = receiverName
      address.receiverMobile = receiverMobile
      address.flatorHouseno = flatorHouseno
      address.area = area
      address.landmark = landmark
      address.addressType = addressType
      address.isPrimaryAddress = isPrimaryAddress
      address.pincode = pincode
      address.city = city
      address.state = state

      await address.save()

      return {
        message: "Address updated successfully",
        data: address,
        status: true
      }
    } catch (error) {
      console.log(error)
      set.status = 400
      return {
        message: "Failed to update address",
        status: false,
        error: error instanceof Error ? error.message : "Unknown error"
      }
    }
  }, {
    params: t.Object({
      id: t.String(),
    }),
    body: t.Object({
      receiverName: t.String(),
      receiverMobile: t.String(),
      flatorHouseno: t.String(),
      area: t.String(),
      landmark: t.String(),
      addressType: t.String(),
      isPrimaryAddress: t.Boolean(),
      pincode: t.String(),
      city: t.String(),
      state: t.String()
    })
  })
  .get('/', async ({ query }) => {
    const { userId } = query
    try {
      const address = await Address.find({ userId })
      return {
        message: "Address fetched successfully",
        data: address,
        status: true
      }
    } catch (error) {
      console.log(error)
      return {
        message: "Failed to fetch address",
        status: false,
        error: error instanceof Error ? error.message : "Unknown error"
      }
    }
  }, {
    query: t.Object({
      userId: t.String(),
    })
  })
  .delete('/:id', async ({ params, set }) => {
    const { id } = params
    try {
      if (!id) {
        set.status = 400
        return {
          message: "All fields are required",
          status: false
        }
      }

      const address = await Address.findByIdAndDelete(id)
      if (!address) {
        set.status = 404
        return {
          message: "Address not found",
          status: false
        }
      }

      return {
        message: "Address deleted successfully",
        status: true
      }
    } catch (error) {
      console.log(error)
      set.status = 400
      return {
        message: "Failed to delete address",
        status: false,
        error: error instanceof Error ? error.message : "Unknown error"
      }
    }
  }, {
    params: t.Object({
      id: t.String(),
    })
  })
  .get('/:userId', async ({ params, set, query }) => {
    const { type } = query
    console.log(type, 'type')
    try {
      const { userId } = params

      if (!userId) {
        set.status = 400
        return {
          message: "All fields are required",
          status: false
        }
      }
      if (type === 'all') {
        const address = await Address.find({ userId })
        return {
          message: "Address fetched successfullyyy",
          data: address,
          status: true
        }
      }
      const address = await Address.findOne({ userId, isPrimaryAddress: true })
      if (!address) {
        const address = await Address.findOne({ userId }).sort({ createdAt: -1 })
        if (!address) {
          set.status = 404
          return {
            message: "Address not found",
            status: false
          }
        }

        return {
          message: "Address fetched successfully",
          data: address,
          status: true
        }
      }

      return {
        message: "Address fetched successfully",
        data: address,
        status: true
      }
    } catch (error) {
      console.log(error)
      set.status = 400
      return {
        message: "Failed to fetch address",
        status: false,
        error: error instanceof Error ? error.message : "Unknown error"
      }
    }
  }, {
    params: t.Object({
      userId: t.String(),
    }),
    query: t.Object({
      type: t.Optional(t.String())
    })
  })
  .patch('/:userId', async ({ params, body, set, query }) => {
    try {
      const { userId } = params
      const { id } = query

      if (!userId) {
        set.status = 400
        return {
          message: "All fields are required",
          status: false
        }
      }

      const address = await Address.findOne({ userId, _id: id })
      if (!address) {
        set.status = 404
        return {
          message: "Address not found",
          status: false
        }
      }
      await Address.updateMany({ userId: address.userId }, { isPrimaryAddress: false })
      address.isPrimaryAddress = true
      await address.save()

      return {
        message: "Address updated successfully",
        status: true
      }
    } catch (error) {
      console.log(error)
    }
  }, {
    params: t.Object({
      userId: t.String(),
    }),
    query: t.Object({
      id: t.String(),
    })
  })

